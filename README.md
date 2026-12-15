# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Role-based access

- Admin: all modules, including User Accounts.
- Receptionist: Patients and Appointments.
- Doctor: Patients, Appointments, Medical Records, Prescriptions, and Medicine Details.
- Patient: Appointments, own prescriptions and prescribed medicines, own medical records, and own bills (all read-only); appointment requests are submitted as `PENDING`.
- Billing: Patients and Billing; billing staff can review prescribed items, adjust generated bill amounts, and update payment details..

Admins create staff login accounts from User Accounts. To bootstrap the first ADMIN account, set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_EMAIL` in the backend environment before startup; the password is stored as a BCrypt hash, a password change is required at first login, and bootstrap is skipped once an ADMIN exists. Creating a doctor or patient profile automatically provisions a corresponding login. Share initial credentials privately, require a password change before the account is used, and never commit credentials to the repository. Existing doctor profiles without a login can be edited and saved once to provision one. Usernames must be unique. Doctors and patients can change their passwords later from the navigation bar. The login role dropdown is populated by `GET /auth/roles`; `POST /auth/login` checks the selected role against the account and returns the verified role and patient ID.

The backend enforces module permissions and scopes patient data to the authenticated account. Patients use `GET /prescriptions/my`, `GET /prescription-details/my`, `GET /medical-records/my`, and `GET /billings/my` to view only their own records; these patient endpoints are read-only. Appointment numbers are assigned automatically by the backend and cannot be changed during edits. Patients and doctors use `GET /appointments/my` to see only their own appointments; doctor access is restricted to appointments assigned to that doctor's linked account, including detail, update, and cancellation operations. Patient appointment creation derives ownership from the authenticated account and forces `PENDING`. Receptionists can only approve pending requests (`PENDING` → `SCHEDULED`); they cannot edit, cancel, or change the status afterward. Doctors can update appointment status after scheduling. Prescription forms allow doctors to add multiple medicine, dosage, duration, and remarks rows with the prescription in one save. Client-side checks are not an authorization boundary.

Set a secret of at least 32 bytes in the backend `JWT_SECRET` environment variable before starting the API. Do not commit the secret.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
