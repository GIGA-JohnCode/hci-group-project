# UI and Functionalities Specification

## 1. Mobile User Interface
*   **Top Navigation Bar**: The top left section displays the application name and icon. The top right section contains a search button.
*   **Bottom Navigation Tab Bar**: Features three primary tabs (Activities, Calendar, Resources) indicated by icons and small text labels.
*   **Hamburger Menu**: Located within the bottom tab section, containing a Login/Logout action and a "Past Activities" button to view previous events.

### 1.1 Activities Tab
*   **Default View**: Displays upcoming activities as vertically stacked cards, sorted chronologically from nearest to farthest date.
*   **Activity Card Details**: Tapping a card expands it to fill the screen space between top and bottom bars. This detailed view displays the event title, type, associated course, date, time and description (scope/syllabus). As well as a button to show resources.
*   **Resource Access**: Activity cards feature a direct "Resources" button, allowing users to bypass the detailed view and immediately access study materials.
*   **Activity Resources View**: Displays uploaded files or external links attached to the specific event. Resources are shown as stacked cards detailing the resource name, type and basic attribution indicating which user added it. Each card having dedicated download button. A filter popup is accessible via a dedicated button to refine results.

### 1.2 Calendar Tab
*   **Default View**: Displays a calendar interface where dates containing scheduled activities are visually highlighted.
*   **Interactions**: Tapping a highlighted date opens the detailed activity card view for that specific event as would've happened if the corresponding card from activities view was tapped. Navigating back or closing the card view returns the user directly to the Calendar tab state.

### 1.3 Resources Tab
*   **Default View**: Displays a list of all courses defined for the semester by the administrators.
*   **Course Resources**: Tapping a course opens a comprehensive view of all resources uploaded directly to that course[cite: 1]. Any resource uploaded here automatically becomes available for association with any activity belonging to that course[cite: 1].
*   **Interactions**: Users can trigger a filter popup or tap the Add (+) button to upload new files or external links to the course repository.

### 1.4 Admin Controls
*   Administrators, constrained to a fixed set of 2-3 users, have elevated privileges integrated seamlessly into the standard UI.
*   The admin bottom navigation bar includes an additional "+" icon in the middle specifically for creating new activity entries.
*   Expanded activity cards display "Modify" and "Delete" options exclusively for administrator accounts.

## 2. Web User Interface
*   **Layout Adaptation**: The interface dynamically adapts to utilize PC and laptop screens, restructuring the bottom tab bar into a permanent side navigation bar.
*   **Content Display**: The vertically stacked mobile cards representing activities and resources transition into a responsive grid of tiles to maximize screen real estate.