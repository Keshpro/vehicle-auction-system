# Database
Database vendor is **not yet selected**. All assessed SQL should be written manually and reviewed.

Suggested structure after selection: `schema/`, `queries/`, `procedures/`, `functions/`, `triggers/`, `views/`, `indexes/`, `transactions/`, `cursors/`, `seeds/`, `tests/`.

Do not use an ORM to generate assessed SQL. Agree on table naming, key types, relationships and SQL dialect before implementation.
## Test Admin Account Setup

For local development and testing only.

1. Start the MySQL server, backend and frontend.
2. Open the registration page.
3. Register using the following details:
   - Full Name: Test Admin
   - Email: testadmin@example.com
   - Password: Obtain the shared test password privately from the team.
   - Phone: 0777777777
   - City: Colombo
4. Open MySQL Workbench.
5. Open and execute `database/setup_test_admin.sql`.
6. Verify that the account status is Active and the role is Admin.
7. Log out and log in using the registered credentials.
8. Access the Admin Dashboard.

If the account already exists, do not register it again. Verify that it is the intended local test account before executing the script.

**Security Notes**

- This account is intended for local development and testing only.
- Do not commit passwords or password hashes to GitHub.
- Do not execute this script against a production or publicly accessible database.