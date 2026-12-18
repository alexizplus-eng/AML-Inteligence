"""Reproducible, fictional name-screening benchmark. Measures hit retrieval, not identity."""
from pathlib import Path
import json
import sys
import time
sys.path.insert(0,str(Path(__file__).resolve().parents[1] / 'backend'))
from aml_intel.screening import sanctions
from aml_intel.screening.lists.ofac import Entry

# Profile, expected listed name, listed aliases. The remaining records act as negatives.
PAIRS = [
    ('Li Wei', 'Liwei', ()), ('Katherine Petrov','Katharine Betrov',()),
    ('Al Noor','Alnoor',()), ('Elena Testerman','Testerman Elena',()),
    ('Jon Samplewood','John Samplewood',()), ('Mikhail Examplova','Michael Examplova',()),
    ('Yusuf Delta','Joseph Delta',()), ('Marta Fictionson','Example Alias',('Marta Fictionson',)),
    ('Ayla Demo','Ayla Maria Demo',()), ('J. Oaktree','James Oaktree',()),
    ('Aleksandr Mockridge','Alexander Mockridge',()), ('Sergey Ivanov','Сергей Иванов',()),
    ('Jose Muller','José Müller',()), ('Giorgos Papadopoulos','Γιώργος Παπαδόπουλος',()),
    ('Lena Wilder','Lena Wider',()), ('Ma Lin','Malin',()),
]
NEGATIVES = ['Cora Bluegrass', 'Nadia Fieldhouse', 'Daniel Sinclair', 'Vera Elmwood', 'Petros Baywater']


def score(pairs=PAIRS, threshold=.85):
    entries = [Entry(str(i),n,'Individual',aliases,(),'') for i,(_,n,aliases) in enumerate(pairs)]
    expected = {(i,str(i)) for i in range(len(pairs))}
    actual = set()
    started = time.perf_counter()
    for i,name in enumerate([p[0] for p in pairs]+NEGATIVES):
        res = sanctions.screen(None, dict(full_name=name), ['DEMO'], threshold=threshold, simulated_list=entries)
        actual.update((i,h['uid']) for h in res['results'])
    tp = len(actual & expected)
    return dict(threshold=threshold, pairs_checked=(len(pairs)+len(NEGATIVES))*len(entries), expected_hits=len(expected),
                correct_hits=tp, missed_hits=len(expected-actual), extra_hits=len(actual-expected),
                recall=round(tp/len(expected),4), precision=round(tp/max(1,len(actual)),4),
                missed_rows=sorted(i+1 for i,_ in expected-actual), extra_rows=sorted(i+1 for i,_ in actual-expected),
                seconds=round(time.perf_counter()-started,3))


if __name__ == '__main__':
    print(json.dumps(score(),indent=2))
