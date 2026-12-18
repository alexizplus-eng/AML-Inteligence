"""Server administration from the command line (web version).

    python -m aml_intel.admin create-user --role Admin [--username NAME]   # asks for the password (never on the command line)
    python -m aml_intel.admin reset-password --username NAME               # temporary password; must be changed at sign-in
    python -m aml_intel.admin unlock --username NAME
    python -m aml_intel.admin list-users
    python -m aml_intel.admin gen-key FILE                                 # new data-encryption key for AML_DATA_KEY_FILE
Run from the backend folder (or inside the container: docker compose exec app python -m aml_intel.admin …).
"""
import argparse
import getpass
import os
import sys


def _accounts():
    from . import config
    from .services import Services
    from .webauth import Accounts
    svc = Services(config.data_dir())
    return Accounts(svc.db)


def _ask_password(prompt='Password (at least 12 characters): '):
    pw = os.environ.get('AML_ADMIN_PASSWORD_STDIN') and sys.stdin.readline().rstrip('\n') or getpass.getpass(prompt)
    if not os.environ.get('AML_ADMIN_PASSWORD_STDIN') and getpass.getpass('Repeat password: ') != pw:
        sys.exit('The passwords do not match.')
    return pw


def main(argv=None):
    from .webauth import ROLES, AuthError
    p = argparse.ArgumentParser(prog='python -m aml_intel.admin')
    sub = p.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('create-user')
    c.add_argument('--username')
    c.add_argument('--role', choices=ROLES, default='Analyst')
    c.add_argument('--name', default='')
    for name in ('reset-password', 'unlock'):
        sub.add_parser(name).add_argument('--username', required=True)
    sub.add_parser('list-users')
    k = sub.add_parser('gen-key')
    k.add_argument('file')
    a = p.parse_args(argv)
    if a.cmd == 'gen-key':
        from cryptography.fernet import Fernet
        if os.path.exists(a.file):
            sys.exit(f'{a.file} already exists — not overwritten (losing the key means losing the data).')
        with open(a.file, 'wb') as f:
            f.write(Fernet.generate_key())
        try:
            os.chmod(a.file, 0o600)
        except OSError:
            pass
        print(f'Key written to {a.file}. Keep a copy in your password manager / vault: without it the data cannot be decrypted.')
        return 0
    acc = _accounts()
    try:
        if a.cmd == 'create-user':
            username = a.username or input('Username: ').strip()
            u = acc.create_user(username, a.role, _ask_password(), a.name, actor='admin-cli', must_change=False)
            print(f'Created {u["username"]} ({u["role"]}). Sign in at the web address and set up two-factor authentication (top right → your name).')
        elif a.cmd == 'reset-password':
            u = next((x for x in acc.list_users() if x['username'].lower() == a.username.lower()), None)
            if not u:
                sys.exit('No such user.')
            acc.update_user(u['id'], 'admin-cli', reset_password=_ask_password('Temporary password: '), unlock=True)
            print('Password reset. The user must change it at the next sign-in.')
        elif a.cmd == 'unlock':
            u = next((x for x in acc.list_users() if x['username'].lower() == a.username.lower()), None)
            if not u:
                sys.exit('No such user.')
            acc.update_user(u['id'], 'admin-cli', unlock=True)
            print('Unlocked.')
        elif a.cmd == 'list-users':
            for u in acc.list_users():
                print(f'{u["username"]:<24} {u["role"]:<9} {"active" if u["active"] else "inactive":<9} MFA {"on" if u["mfa_enabled"] else "off":<4} last sign-in {u["last_login"] or "never"}')
    except AuthError as e:
        sys.exit(str(e))
    return 0


if __name__ == '__main__':
    sys.exit(main())
