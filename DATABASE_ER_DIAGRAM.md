# Database ER Diagram

```mermaid
erDiagram
    DEPARTMENTS ||--o{ COURSES : offers
    DEPARTMENTS ||--o{ SUBJECTS : owns
    DEPARTMENTS ||--o{ BATCHES : contains
    DEPARTMENTS ||--o{ TEACHERS : employs
    DEPARTMENTS ||--o{ STUDENTS : enrolls

    COURSES ||--o{ SUBJECTS : includes
    COURSES ||--o{ BATCHES : groups
    COURSES ||--o{ STUDENT_ENROLLMENTS : tracks

    BATCHES ||--o{ SECTIONS : divides
    TEACHERS ||--o{ SUBJECTS : teaches
    TEACHERS ||--o{ SECTIONS : advises

    SEMESTERS ||--o{ STUDENT_ENROLLMENTS : period
    STUDENTS ||--o{ STUDENT_ENROLLMENTS : history

    STUDENTS ||--o{ ATTENDANCE_RECORDS : marks
    CLASS_SESSIONS ||--o{ ATTENDANCE_RECORDS : contains
    SUBJECTS ||--o{ CLASS_SESSIONS : schedules

    EXAMINATIONS ||--o{ MARKS : records
    STUDENTS ||--o{ MARKS : earns
    SUBJECTS ||--o{ MARKS : evaluates

    USERS ||--o| STUDENTS : links
    USERS ||--o| TEACHERS : links
```
