"""Isolated duplicate-launch, disconnect and uncertain-save coverage."""
import asyncio
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import AsyncMock

from aml_intel.desktop_session import DesktopInstance, DesktopWindows
from aml_intel.services import Services, Invalid


class DesktopTests(unittest.TestCase):
    def test_second_launch_signals_owner(self):
        with tempfile.TemporaryDirectory() as d:
            first,second = DesktopInstance(d),DesktopInstance(d)
            try:
                self.assertTrue(first.claim())
                self.assertFalse(second.claim())
                self.assertTrue(first.requested())
                self.assertFalse(first.requested())
                first.close()
                self.assertTrue(second.claim())
            finally:
                first.close()
                second.close()

    def test_windows_and_reload(self):
        t=[0]
        windows=DesktopWindows(threading.Event(),lambda:t[0])
        windows.opening()
        t[0]=70
        self.assertFalse(windows.expired())
        with windows.window():
            with windows.window():
                t[0]+=600
                self.assertEqual(windows.connected,2)
            t[0]+=300
            self.assertFalse(windows.expired())
        t[0]+=8
        self.assertFalse(windows.expired())
        with windows.window():
            t[0]+=200
            self.assertFalse(windows.expired())
        t[0]+=16
        self.assertTrue(windows.expired())

    def test_stream_cancel(self):
        async def run():
            windows=DesktopWindows(threading.Event())
            request=AsyncMock()
            request.is_disconnected.return_value=False
            gen=windows.stream(request)
            self.assertEqual(await anext(gen),b'open\n')
            self.assertEqual(windows.connected,1)
            await gen.aclose()
            self.assertEqual(windows.connected,0)
        asyncio.run(run())


class SaveTests(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.s=Services(Path(temp.name))
        self.addCleanup(self.s.db.conn().close)
        self.p=dict(full_name='Elena Varga',dob='1987-08-26',subject_type='individual',
                    id_numbers=[dict(type='National ID',number='XX-987654')])
    def test_override_retry(self):
        self.s.create_case(self.p)
        c=self.s.create_case(self.p,allow_duplicate=True,request_id='b'*32)
        r=self.s.create_case(self.p,allow_duplicate=True,request_id='b'*32)
        self.assertEqual(r['id'],c['id'])
        self.assertTrue(r['already_saved'])
        self.assertEqual(len(self.s.list_cases()),2)
        with self.assertRaises(Invalid):
            self.s.create_case(dict(self.p,dob='1990-09-10'),request_id='b'*32)
    def test_same_user_concurrent_retry(self):
        def task(i):
            try:
                return self.s.create_case(self.p,request_id='c'*32)
            finally:
                self.s.db.conn().close()
        with ThreadPoolExecutor(4) as exe:
            rows=list(exe.map(task,range(4)))
        self.assertEqual(len({r['id'] for r in rows}),1)
        self.assertEqual(sum(bool(r.get('already_saved')) for r in rows),3)
        self.assertEqual(len(self.s.list_cases()),1)
    def test_dob_and_id_only_warn(self):
        c=self.s.create_case(self.p)
        for profile in [dict(self.p,dob='26/08/1987',id_numbers=[]),
                        dict(self.p,full_name='Elena M. Varga',id_numbers=[dict(type='National ID',number='XX987654')])]:
            self.assertEqual(self.s.create_case(profile)['duplicates'][0]['id'],c['id'])
        self.assertEqual(len(self.s.list_cases()),1)
