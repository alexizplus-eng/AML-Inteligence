"""FICTIONAL UBO-check demonstration. Every name, number and register record here is invented and labelled SIMULATED.

It shows each outcome the UBO Check can produce: a match, a difference (date of birth), a company layer registered abroad
that the register cannot see through, an owner on the register the client did not declare (control without shares), and a
hit on the fictional demonstration sanctions list.
"""
COMPANY = dict(name='Harbourline Example Trading Ltd (FICTIONAL)', jurisdiction='GB', registration_number='DEMO0001', lei=None)

DECLARED = [
    dict(kind='person', name='Maria Example Georgiou', dob='1979-04-18', nationality='Cyprus', residence='Cyprus', share=40,
         source='Declared by the client — fictional onboarding form'),
    dict(kind='person', name='Daniel Sample Whitfield', dob='1983-09-02', nationality='United Kingdom', residence='United Kingdom', share=25,
         source='Declared by the client — fictional onboarding form'),
    dict(kind='company', name='Example Shell Trading LLC', jurisdiction='MH', registration_number='FICT-77810', share=35,
         source='Declared by the client — fictional structure chart'),
]
DECLARED_BEHIND_SHELL = dict(kind='person', name='Petros Fictional Andreou', dob='1968-01-30', nationality='Greece', residence='Cyprus', share=100,
                             source='Declared by the client — fictional structure chart')


def register_snapshot():
    url = None   # simulated: there is no real register page for fictional companies
    common = dict(source='SIMULATED register (demo)', url=url, retrieved_at='SIMULATED', parent=None, depth=0, held_in='DEMO0001', layer_note=None,
                  simulated=True)
    return dict(statements=[], owners=[
        dict(common, rid='demo:psc1', kind='person', name='GEORGIOU, Maria Example', dob='1979-04', nationality='Cypriot', residence='Cyprus',
             share=[25.0, 50.0], votes=[25.0, 50.0], control=['Ownership of shares 25–50%', 'Voting rights 25–50%'], registration_number=None, jurisdiction=None),
        dict(common, rid='demo:psc2', kind='person', name='WHITFIELD, Daniel Sample', dob='1981-09', nationality='British', residence='United Kingdom',
             share=[25.0, 50.0], votes=None, control=['Ownership of shares 25–50%'], registration_number=None, jurisdiction=None),
        dict(common, rid='demo:psc3', kind='company', name='EXAMPLE SHELL TRADING LLC', dob=None, nationality=None, residence=None,
             share=[25.0, 50.0], votes=None, control=['Ownership of shares 25–50%'], registration_number='FICT-77810', jurisdiction='Marshall Islands',
             layer_note='Registered outside the UK (or no UK number given): its owners cannot be read from Companies House — use the manual registry search.'),
        dict(common, rid='demo:psc4', kind='person', name='BRENNAN, Oliver Test', dob='1990-06', nationality='British', residence='United Kingdom',
             share=None, votes=None, control=['Significant influence or control'], registration_number=None, jurisdiction=None),
    ])


def load(ubo):
    """Create (or recreate) the demonstration UBO check. Returns its id."""
    for c in ubo.list():
        if c['is_demo']:
            ubo.delete(c['id'])
    r = ubo.create(COMPANY, threshold=25, is_demo=True)
    for o in DECLARED:
        ubo.add_owner(r['id'], o)
    shell = next(o for o in ubo.get(r['id'])['declared'] if o['kind'] == 'company')
    ubo.add_owner(r['id'], dict(DECLARED_BEHIND_SHELL, parent=shell['id']))
    ubo.db.audit('ubo.demo_loaded', None, {'ubo_check': r['id']})
    return r['id']
