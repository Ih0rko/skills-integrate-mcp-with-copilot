# Mergington High School Activities API

A super simple FastAPI application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- Publicly view activity participants
- Teacher login required to register or unregister students

## Getting Started

1. Install the dependencies:

   ```
   pip install fastapi uvicorn
   ```

2. Configure teacher authentication in the environment before starting the app:

   - `TEACHER_USERNAME` and `TEACHER_PASSWORD` are the teacher credentials.
   - `SESSION_SECRET` must be a randomly generated secret with at least 32 characters.
   - `COOKIE_SECURE` defaults to `true`; set it to `false` only for local HTTP development.

   Generate a session secret with:

   ```
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```

   Keep these values out of source control. The app intentionally does not store passwords
   in a JSON file.

3. Run the application:

   ```
   uvicorn app:app --app-dir src --host 127.0.0.1 --port 8000
   ```

4. Open your browser and go to:
   - API documentation: http://localhost:8000/docs
   - Alternative documentation: http://localhost:8000/redoc

## API Endpoints

| Method | Endpoint                                                             | Description                                                  |
| ------ | -------------------------------------------------------------------- | ------------------------------------------------------------ |
| GET    | `/activities`                                                        | Get all activities and their current participants           |
| GET    | `/auth/session`                                                      | Check whether the current browser is logged in as a teacher |
| POST   | `/auth/login`                                                        | Log in with the configured teacher username and password    |
| POST   | `/auth/logout`                                                       | Log out the current browser                                  |
| POST   | `/activities/{activity_name}/signup?email=student@mergington.edu`    | Register a student (teacher login required)                  |
| DELETE | `/activities/{activity_name}/unregister?email=student@mergington.edu` | Unregister a student (teacher login required)                |

## Data Model

The application uses a simple data model with meaningful identifiers:

1. **Activities** - Uses activity name as identifier:

   - Description
   - Schedule
   - Maximum number of participants allowed
   - List of student emails who are signed up

2. **Students** - Uses email as identifier:
   - Name
   - Grade level

All data is stored in memory, which means data will be reset when the server restarts.
