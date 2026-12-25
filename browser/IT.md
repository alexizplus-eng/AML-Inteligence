# AML Intelligence for the team

This folder is the source for an internal web service. Analysts open an approved HTTPS address in their browser. Keep the source, database, PDF files, credentials and keys off the public web. The separate offline screening file runs independently and does not synchronise cases with this service.

## Handover to IT

1. Review the code, locked dependencies and outstanding security alerts, including the previously reported Pillow alert. Validate the build on your approved infrastructure. Use fictional cases until sign-off. The browser smoke test on Windows did not exercise Docker, production HTTPS or your identity and network policy.
2. On the approved host, use Docker Compose v2 with a private network. Copy `.env.example` to `.env`. Set `AML_ALLOWED_HOSTS` to the approved host name plus localhost and 127.0.0.1. Set session and MFA policy. Keep all secrets outside the source folder where practicable. Do not copy any desktop case database or overwrite an existing data key.
3. For a fresh installation on Linux, build the image and initialise a new data key once. The sample assumes the Dockerfile user has UID 10001, with a matching group. The secret file must be readable by this user alone inside the container.

```sh
docker compose build app
sudo install -d -m 0700 -o 10001 -g 10001 secrets
docker run --rm --network none -v "$PWD/secrets:/secrets" aml-intelligence:2.5.1-web python -m aml_intel.admin gen-key /secrets/aml_data_key
docker compose up -d app
docker compose exec app python -m aml_intel.admin create-user --role Admin
```

4. Store a protected backup of the key separately from the data volume. Test restoration in a separate environment. For an existing installation, use the authorised key and backup procedure before any migration.
5. The app port binds to the host loopback interface. Put the service behind your approved internal HTTPS reverse proxy. Restrict access to your corporate network. Configure the exact trusted proxy address in Compose, set the original Host and forwarded protocol, and discard untrusted forwarding headers. The optional Caddy profile has its own fixed proxy address and public certificate provisioning. Use it only with explicit IT approval and suitable DNS. There is no need to publish this service on the Internet.
6. Verify `/api/health`, then open `/AML_Intelligence.html` on the service. Test sign-in, MFA, individual roles, blocked anonymous access, PDF import, evidence references, decisions, approval, audit and recovery with fictional data. Keep external research disabled until the relevant services and disclosures are approved. Give analysts the internal link only.

The frontend sources are under `frontend/`. The server and a prebuilt UI are under `backend/`. Docker rebuilds the interface from source. The user guide, security notes and existing known issues are under `docs/`. Desktop startup steps in those documents do not apply to this package.
