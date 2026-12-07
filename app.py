from flask import Flask, render_template, request, redirect
import sqlite3

from datetime import date

app = Flask(__name__)

DATABASE = "database.db"


def get_connection():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


# Create tables and safely update an existing database
def create_database():
    connection = get_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            student_class TEXT NOT NULL,
            subjects TEXT NOT NULL
        )
    """)

    columns = [
        row["name"]
        for row in connection.execute(
            "PRAGMA table_info(students)"
        ).fetchall()
    ]

    if "daily_target" not in columns:
        connection.execute("""
            ALTER TABLE students
            ADD COLUMN daily_target TEXT DEFAULT '2'
        """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS student_subjects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            subject_name TEXT NOT NULL,
            total_chapters INTEGER NOT NULL,
            FOREIGN KEY(student_id) REFERENCES students(id)
        )
    """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS study_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL,
            chapter TEXT NOT NULL,
            study_date TEXT NOT NULL,
            study_time TEXT NOT NULL,
            duration INTEGER NOT NULL
        )
    """)

    columns = [
        row["name"]
        for row in connection.execute(
            "PRAGMA table_info(study_sessions)"
        ).fetchall()
    ]

    if "completed" not in columns:
        connection.execute("""
            ALTER TABLE study_sessions
            ADD COLUMN completed INTEGER DEFAULT 0
        """)

    connection.commit()
    connection.close()


def get_student():
    connection = get_connection()

    student = connection.execute(
        "SELECT * FROM students WHERE id = 1"
    ).fetchone()

    connection.close()
    return student


def get_subjects():
    connection = get_connection()

    subjects = connection.execute("""
        SELECT * FROM student_subjects
        WHERE student_id = 1
        ORDER BY id
    """).fetchall()

    connection.close()
    return subjects


@app.route("/")
def home():
    return render_template("index.html")



@app.route("/dashboard")
def dashboard():
    student = get_student()
    subjects = get_subjects()

    connection = get_connection()

    today_minutes = connection.execute("""
        SELECT COALESCE(SUM(duration), 0)
        FROM study_sessions
        WHERE completed = 1 AND study_date = ?
    """, (date.today().isoformat(),)).fetchone()[0]

    connection.close()

    show_setup = (
        request.args.get("setup") == "1"
        and student is None
    )

    return render_template(
        "dashboard.html",
        student=student,
        subjects=subjects,
        show_setup=show_setup,
        study_minutes=today_minutes
    )


@app.route("/profile", methods=["GET", "POST"])
def profile():

    message = ""

    if request.method == "POST":

        name = request.form.get("name", "").strip()
        student_class = request.form.get(
            "student_class", ""
        ).strip()

        subject_names = request.form.getlist("subject_name[]")
        chapter_counts = request.form.getlist("total_chapters[]")

        daily_target = request.form.get("daily_target", "2")

        valid_target = daily_target in [
            str(hour) for hour in range(2, 9)
        ]

        valid_subjects = []

        if len(subject_names) == len(chapter_counts):
            for subject, chapters in zip(
                subject_names, chapter_counts
            ):
                subject = subject.strip()

                try:
                    chapters = int(chapters)

                    if subject and chapters > 0:
                        valid_subjects.append(
                            (subject, chapters)
                        )
                    else:
                        valid_subjects = []
                        break

                except ValueError:
                    valid_subjects = []
                    break

        if (
            not name
            or not student_class
            or not valid_target
            or not valid_subjects
        ):
            message = "Please complete all fields correctly."

        else:
            connection = get_connection()

            try:
                connection.execute("""
                    INSERT OR REPLACE INTO students
                    (id, name, student_class, subjects, daily_target)
                    VALUES (
                        1, ?, ?, ?, ?
                    )
                """, (
                    name,
                    student_class,
                    ", ".join(s[0] for s in valid_subjects),
                    daily_target
                ))

                connection.execute("""
                    DELETE FROM student_subjects
                    WHERE student_id = 1
                """)

                for subject, chapters in valid_subjects:
                    connection.execute("""
                        INSERT INTO student_subjects
                        (student_id, subject_name, total_chapters)
                        VALUES (1, ?, ?)
                    """, (subject, chapters))

                connection.commit()
                return redirect("/dashboard")

            except sqlite3.Error:
                connection.rollback()
                message = "Could not save profile. Please try again."

            finally:
                connection.close()

    student = get_student()
    subjects = get_subjects()

    return render_template(
        "profile.html",
        student=student,
        subjects=subjects,
        message=message
    )


@app.route("/clear-profile", methods=["POST"])
def clear_profile():
    connection = get_connection()

    connection.execute(
        "DELETE FROM student_subjects WHERE student_id = 1"
    )

    connection.execute(
        "DELETE FROM students WHERE id = 1"
    )

    connection.commit()
    connection.close()

    return redirect("/profile")

@app.route("/planner", methods=["GET", "POST"])
def planner():

    connection = get_connection()

    if request.method == "POST":

        subject = request.form.get("subject", "").strip()
        chapter = request.form.get("chapter", "").strip()
        study_date = request.form.get("study_date", "")
        study_time = request.form.get("study_time", "")
        duration = request.form.get("duration", "")

        if subject and chapter and study_date and study_time:
            try:
                duration = int(duration)

                if duration > 0:
                    connection.execute("""
                        INSERT INTO study_sessions
                        (subject, chapter, study_date,
                         study_time, duration)
                        VALUES (?, ?, ?, ?, ?)
                    """, (
                        subject, chapter, study_date,
                        study_time, duration
                    ))

                    connection.commit()

            except ValueError:
                pass

    sessions = connection.execute("""
        SELECT * FROM study_sessions
        ORDER BY study_date, study_time
    """).fetchall()

    connection.close()

    return render_template(
        "planner.html",
        sessions=sessions
    )

@app.route("/complete-session/<int:session_id>", methods=["POST"])
def complete_session(session_id):
    connection = get_connection()

    connection.execute("""
        UPDATE study_sessions
        SET completed = 1
        WHERE id = ?
    """, (session_id,))

    connection.commit()
    connection.close()

    return redirect("/planner")

@app.route("/delete-session/<int:session_id>", methods=["POST"])
def delete_session(session_id):
    connection = get_connection()

    connection.execute("""
        DELETE FROM study_sessions
        WHERE id = ?
    """, (session_id,))

    connection.commit()
    connection.close()

    return redirect("/planner")


@app.route("/clear-schedule", methods=["POST"])
def clear_schedule():
    connection = get_connection()

    connection.execute("DELETE FROM study_sessions")

    connection.commit()
    connection.close()

    return redirect("/planner")

@app.route("/revision")
def revision():
    return render_template("revision.html")


@app.route("/practice")
def practice():
    return render_template("practice.html")


@app.route("/lectures")
def lectures():
    return render_template("lectures.html")


if __name__ == "__main__":
    create_database()
    app.run(debug=True)
