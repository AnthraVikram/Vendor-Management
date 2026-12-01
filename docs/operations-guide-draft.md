# Operations guide (draft)

**Status**: draft, started with VM-001 (task T042). The full operations guide (deploy, backup, restore, rollback, access removal) is written at handover (roadmap stage 14). Nothing here adds a rule: every step below restates the approved decisions DEC-24 to DEC-27 and SET-20 (`specs/baseline/decisions.md`, VM-001 spec section 15.1).

## Emergency Administrator recovery

Use this only when an Administrator cannot reach their verified contact, or has also lost their password, **and no other active Administrator is available**. If another active Administrator is available, that Administrator corrects the contact from the Staff page instead (DEC-24(b)); no emergency procedure is needed.

### Roles (designated in advance, recorded here before the pilot)

| Role | Who | Designated by | Notes |
|---|---|---|---|
| Recovery custodian (primary) | _to be recorded_ | ICON company owner or a Director (DEC-25.1) | Approves a recovery. Not a VM System role; gets no application access |
| Recovery custodian (backup, optional) | _to be recorded_ | ICON company owner or a Director (DEC-25.1) | |
| Deployment operator | _to be recorded_ | ICON company owner or a Director (DEC-26.1) | Runs the script. Never the affected Administrator; cannot authorise a recovery |

### Steps

1. **Verify identity (DEC-25.2, DEC-26.3).** The custodian verifies the person's identity in person or by controlled live video, and a second authorised ICON representative (another owner or Director, or a senior representative authorised in writing by one; independent of the Administrator and the custodian) confirms the person is the legitimate account holder. Record the method and outcome. Keep no unnecessary copies of identity documents.
2. **Record the recovery in the Emergency Account Recovery Register (DEC-25.3).** The register is kept outside the application, open only to authorised company management, and kept at least three years (DEC-26.4). Record: the affected account and person, the reason, the verification method and outcome, who authorised and who performed it, the date and time, the actions taken, and later the confirmation that OTP verification was completed.
3. **Run the script (deployment operator only).** From the repository, with the application's database settings:

   ```powershell
   # Contact correction (DEC-24(a), SET-20): the new contact stays unverified until the Administrator enters the code.
   npx tsx api/scripts/emergency-reset.ts --account <email or account id> --action contact --kind EMAIL --value <new email> --reason "<why>" --authorised-by "<custodian name>"

   # Password reset (DEC-25.4): prints a temporary password; every session ends; a change is forced at next sign-in.
   npx tsx api/scripts/emergency-reset.ts --account <email or account id> --action password --reason "<why>" --authorised-by "<custodian name>"
   ```

   The script refuses anything other than an active Administrator account, and requires the reason and the custodian. It records the event in application history under the system actor **ICON Emergency Recovery**, with the custodian as authorising and the reason (DEC-27, SET-20). It never records the temporary password or any code.
4. **Deliver the temporary password securely (DEC-26.2)**, only for a password reset: in person, or through a trusted encrypted secret-sharing service with short expiry and one-time access. Never to an unverified email address and never by ordinary chat.
5. **The Administrator completes recovery in the application**: signs in, changes the temporary password (FR-072), and verifies the new contact with the code sent to it. Nobody marks a contact verified on their behalf. Record the completed verification in the register.
