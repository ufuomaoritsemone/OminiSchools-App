# 🔑 Mock User Accounts for Testing

Use these email addresses to log into the school-agnostic portal when the API backend is down (running in offline fallback/demo mode). 

You can use **any password** (or leave it empty) when logging in with these credentials.

## 👥 Greenwood Academy (School ID: `11111111-1111-1111-1111-111111111111`)

| Role | Name | Email Address | Dashboard Route |
| :--- | :--- | :--- | :--- |
| **School Administrator** | Charles Xavier | `admin@greenwood.edu` | `/admin` |
| **Teacher** | Ororo Munroe | `ororo.munroe@greenwood.edu` | `/teacher` |
| **Student** | Scott Summers | `scott.summers@greenwood.edu` | `/student` |

---

## 👥 Summit International (School ID: `22222222-2222-2222-2222-222222222222`)

| Role | Name | Email Address | Dashboard Route |
| :--- | :--- | :--- | :--- |
| **School Administrator** | Bruce Wayne | `director@summit.school` | `/admin` |
| **Teacher** | Selina Kyle | `selina.kyle@summit.school` | `/teacher` |
| **Student** | Dick Grayson | `dick.grayson@summit.school` | `/student` |

---

## 📝 How to Test

1. Navigate to the login page (`http://localhost:3001` or the running web client).
2. Input one of the email addresses listed above.
3. Click **Sign In**.
4. The system will automatically detect the backend state, resolve the school identity, set the required multi-tenant parameters in browser storage, and route you to the appropriate role-based dashboard.
