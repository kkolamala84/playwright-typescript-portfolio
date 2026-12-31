# Spec: Authentication (@feature-login, team-alpha)
- Valid standard_user signs in to Products. (FR-AUTH-1)
- locked_out_user gets the locked error. (FR-AUTH-2)
- Wrong password, empty username, empty password each get a specific error. (FR-AUTH-3)
- /inventory.html without a session redirects to login with an access error. (FR-AUTH-4)
- Logout returns to the login page.
- problem_user and visual_user sessions coexist without bleeding. (FR-AUTH-5)
