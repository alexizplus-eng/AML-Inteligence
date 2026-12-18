"""Portable launcher regression tests. No browser, real profile or server required."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from tools.windows_installer.build_installer import desktop_bat


class PortableLauncherTest(unittest.TestCase):
    def test_batch_format_and_mode(self):
        for demo in (False, True):
            raw = desktop_bat(demo)
            self.assertNotIn(b'\n', raw.replace(b'\r\n', b''))
            launch, = (line for line in raw.decode('ascii').splitlines() if line.startswith('start '))
            self.assertEqual(launch.endswith(' --demo'), demo)
            self.assertIn('runtime\\pythonw.exe"', launch)

    @unittest.skipUnless(os.name == 'nt', 'Tests Windows batch expansion in cmd.exe')
    def test_relative_call_stays_at_portable_root(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / 'AML Intelligence'
            backend = root / 'app' / 'backend'
            pythonw = root / 'runtime' / 'pythonw.exe'
            launcher = backend / 'launcher.py'
            backend.mkdir(parents=True)
            pythonw.parent.mkdir()
            pythonw.touch()
            launcher.touch()
            wrapper = Path(tmp) / 'wrapper.bat'
            wrapper.write_bytes(b'@echo off\r\ncd /d "%~dp0AML Intelligence"\r\ncall "Start AML Intelligence.bat"\r\n')
            for demo in (False, True):
                # Show what cmd actually resolved without starting a GUI process.
                script = desktop_bat(demo).replace(b'start "" ', b'echo ', 1)
                (root / 'Start AML Intelligence.bat').write_bytes(script)
                result = subprocess.run(
                    ['cmd.exe', '/d', '/u', '/c', wrapper.name], cwd=tmp,
                    stdin=subprocess.DEVNULL, capture_output=True, timeout=10,
                )
                output = result.stdout.decode('utf-16-le').strip()
                self.assertEqual(result.returncode, 0, output)
                expected = f'/D "{backend}" "{pythonw}" "{launcher}"'
                self.assertEqual(output.casefold(), expected.casefold() + (' --demo' if demo else ''))
