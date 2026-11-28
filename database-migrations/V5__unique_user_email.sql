-- Better Auth checks for an existing email before sign-up, but two requests at the same time
-- could both pass that check. The database makes the rule absolute.
-- lower(): "Aino@X" and "aino@x" are the same address.
CREATE UNIQUE INDEX app_user_email_unique ON app_user (lower(email));
