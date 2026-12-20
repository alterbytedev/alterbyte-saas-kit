# Finding out what went wrong

The app saves every error it runs into, with the person, the page and the line
of code. Admins see them under **Errors** in the dashboard.

## Someone reports a problem

1. Ask for the **error ID** on their screen. The person presses **Copy error ID** and sends it to you. No ID? Their email address is enough.
2. Open **Errors** and search for the ID or the address, like a ticket number.
3. Open the error and press **Copy Error Context**.
4. Paste it into Claude, Cursor or Codex with this project open.

The copied text holds everything needed to find the cause: the message, the file
and line, the code around it, the steps before it, the browser and the version
of the app. It never contains the name or the email address of the person.

5. After the fix is live, press **Mark as fixed**. If the error comes back, it opens again by itself.

## What you see

| Part | Meaning |
| --- | --- |
| Times | How often it happened. The same error is one row |
| Place | The file and line in our code |
| Error ID | What the person saw. Every time has its own when it happened in the browser |
| Version | The commit that was running |
| Last times | The last 20, with who it happened to. Click one to see that one |

Errors stay for 90 days after the last time, and at most 500 different ones.

## Who can see them

Only admins, until you tick **Errors** for another role under **Roles**. The page
shows email addresses and small parts of the source code, so give it to people
who may see both.

## What is not in there

- Wrong passwords, empty fields and other normal mistakes of people.
- Lost internet connections.
- Errors while the database is down. Those are in the log of your host: on Vercel, **Logs** in your project.
- Passwords, tokens and email addresses in messages are replaced by `[removed]` and `[email]`.

To save an error in your own code, see [Errors](../ai/errors.md).
