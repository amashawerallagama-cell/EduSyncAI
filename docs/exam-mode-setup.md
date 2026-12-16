# Exam Mode (premium): admin setup

Exam Mode is unlocked with a **one-time code**. A code works once, for one account, on one phone.

## 1. Add the Firestore security rules (required, one time)

Firebase Console → Firestore Database → **Rules**. Add these two blocks inside your existing
`match /databases/{database}/documents { ... }` and press **Publish**.

```
// One-time Exam Mode unlock codes
match /unlockCodes/{code} {
  // The app looks a code up by its exact ID (it can never list unused codes).
  allow get: if request.auth != null;
  // A student can see only the codes they redeemed.
  allow list: if request.auth != null && resource.data.redeemedBy == request.auth.uid;
  // Redeem = mark an UNUSED code as used by this account + phone. Nothing else.
  allow update: if request.auth != null
    && request.auth.token.firebase.sign_in_provider != 'anonymous'
    && resource.data.status == 'unused'
    && (!('email' in resource.data) || resource.data.email == ''
        || resource.data.email.lower() == request.auth.token.email.lower())
    && request.resource.data.diff(resource.data).affectedKeys()
         .hasOnly(['status', 'redeemedBy', 'deviceId', 'redeemedAt'])
    && request.resource.data.status == 'redeemed'
    && request.resource.data.redeemedBy == request.auth.uid
    && request.resource.data.deviceId is string
    && request.resource.data.redeemedAt == request.time;
  allow create, delete: if false; // only you, from the Firebase Console
}

// Mock exam results (skip if your rules already cover users/{uid}/**)
match /users/{uid}/mockExams/{examId} {
  allow read, create: if request.auth != null && request.auth.uid == uid;
}
```

These rules are what make a code single-use. Without them (for example if Firestore is still in
"test mode"), a modified app could skip the checks.

## 2. When a student emails you ("Need to cover up")

The email already contains the student's account email, account ID, university and degree details, and the
phone's Device ID.

1. Send them the payment details. Wait for the payment.
2. Generate a code:

   ```
   node scripts/generate-unlock-code.js student@email.com
   ```

3. Firebase Console → Firestore → collection **`unlockCodes`** → **Add document**:
   - Document ID: the code without dashes (the script prints it)
   - `status` (string): `unused`
   - `email` (string): the student's account email from their request. Only that account can use the code.
4. Email the student the code (e.g. `TJNV-QE8F-7ZZP`).

The student opens the **Exam Mode** tab, enters the code, and the tab changes from **Locked** to **Exam Mode**.

## Codes and phones

- After use, the document shows `status: redeemed`, `redeemedBy` (account ID), `deviceId` and `redeemedAt`.
- Using the code again fails, from any account or phone.
- If the same account signs in on another phone, Exam Mode stays **Locked** there. The app tells the student
  that it is unlocked on another phone.
- **Student changed phones / factory reset:** in the code's document, change `deviceId` to the new phone's
  Device ID (from their new email), or issue a new code.
- Android keeps the Device ID after an app reinstall. On iPhone it changes only if every app from this
  developer is deleted.
