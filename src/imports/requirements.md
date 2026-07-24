# Requirements Specification — Class Event & Resource Coordination System

## 1. System Overview

The system coordinates academic event information and preparation resources for
a fixed cohort of approximately 60 students. It consists of a mobile application
and a web application sharing a common backend.

1. A designated set of 2-3 administrators create and maintain event entries
   (class tests, lab tasks, assignments, etc.), each containing full details.
2. All users receive a push notification when an event is created, and a second
   reminder notification as the event approaches, which users can disable or
   customize.
3. Admins define the semester's courses, each automatically establishing a
   course-level resource section. Any user, not only administrators, can upload
   resources to a course's resource section or to a specific event, with
   resources flowing between the two.
4. All users can view event details and associated resources at any time via the
   mobile or web application.

### 1.1 Stakeholders

| Stakeholder                      | Description                                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Students (~60)                   | The full cohort; primary end users, both consumers of event/resource information and potential contributors of resources |
| Administrators (2-3 individuals) | Responsible for creating and maintaining event and course entries                                                        |
| Volunteers                       | Users who chooses to upload resources                                                                                    |
| Course instructors               | Not direct users of the system; original source of the event information administrators enter                            |

## 2. Functional Requirements

| ID    | Requirement                                                                                                                                                                                                                                                        | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| FR-1  | The system shall allow a designated, fixed set of 2-3 administrators to create and edit event entries, each containing: title, event type (e.g., class test, lab task, assignment), associated course, date and time, scope/syllabus, and a free-text description. | Must     |
| FR-2  | The system shall allow any user to view all event entries, past and upcoming, with complete detail.                                                                                                                                                                | Must     |
| FR-3  | The system shall send a push notification to all users when a new event entry is created or modified on a later date.                                                                                                                                                                          | Must     |
| FR-4  | The system shall send a reminder push notification to all users as an event's date approaches. Users shall be able to disable reminder notifications entirely or customize them (e.g., adjust the reminder lead time) according to their own preference.           | Must     |
| FR-5  | The system shall allow any user, not limited to administrators, to attach a resource (uploaded file or external link) to a specific event entry.                                                                                                                   | Must     |
| FR-6  | Resources attached to the system shall remain persistently accessible, without expiry or loss.                                                                                                                                                                     | Must     |
| FR-7  | Administrators shall define the set of courses for the semester at the start of term; each defined course shall automatically establish a corresponding course-level resource section.                                                                             | Must     |
| FR-8  | The system shall allow any user to upload resources directly to a course's resource section or to a specific event.                                                                                                                                                | Must     |
| FR-9  | Any resource uploaded to a course shall be available for association with any activity belonging to that course, and any resource uploaded to an activity shall automatically become part of the parent course's resource collection.                              | Must     |
| FR-10 | Users shall register using their university student email address and new password, with registration and login requiring the minimum steps necessary.                                                                                                                              | Must     |
| FR-11 | The system should record basic attribution indicating which user added a given resource.                                                                                                                                                                           | Should   |

## 3. Non-Functional Requirements

| ID    | Requirement                                                                                                                                              | Priority |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| NFR-1 | The system must be usable without instruction on first use; the mobile interface must remain visually simple as functionality is added.                  | Must     |
| NFR-2 | Push notifications must be delivered near-real-time upon event creation, and scheduled reminder notifications must fire reliably at their intended time. | Must     |
| NFR-3 | Event and resource data must not silently disappear or become outdated.                                                                                  | Must     |
| NFR-4 | The system must operate entirely within free-tier hosting and third-party services, incurring no monetary cost.                                          | Must     |
| NFR-5 | The mobile and web clients must reflect a single, shared data source, with no manual synchronization step required between them.                         | Must     |
| NFR-6 | The system must reliably support approximately 60 concurrent users; broader scalability is explicitly not a design goal.                                 | Must     |
| NFR-7 | The system's ongoing usefulness must not depend solely on continuous effort from the small administrator set.                                            | Should   |

## 4. Explicitly Out of Scope

- Event-creation access for the full student cohort.
- Moderation or reporting tooling for user-submitted resources.
- Support for multiple cohorts or course sections.
