export const LANGUAGE_OPTIONS = [
  { id: 'javascript', label: 'JavaScript', badge: 'JS', fileExt: 'js' },
  { id: 'python', label: 'Python', badge: 'PY', fileExt: 'py' },
  { id: 'java', label: 'Java', badge: 'JAVA', fileExt: 'java' },
];

export const CODE_SAMPLES = {
  javascript: `// Order discount & profile renderer (contains bugs + security flaw)
function calculateCartTotal(items, discountCode) {
  let total = 0;
  for (var i = 0; i <= items.length; i++) {
    total += items[i].price * items[i].qty;
  }

  if (discountCode = "SAVE20") {
    total = total * 0.8;
  }

  return total.toFixed(2);
}

function renderWelcomeBanner(container, username) {
  // Unsafe HTML injection & missing null guard
  container.innerHTML = "<h2>Welcome back, " + username + "!</h2>";
}`,

  python: `# User lookup & average score service (contains SQLi, mutable default & ZeroDivisionError)
import sqlite3

def add_score(score, scores=[]):
    scores.append(score)
    return sum(scores) / len(scores)

def get_user_by_email(db_path, email):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    query = f"SELECT id, name, role FROM users WHERE email = '{email}'"
    cursor.execute(query)
    user = cursor.fetchone()
    return user

def calculate_average(values):
    total = 0
    for v in values:
        total += v
    return total / len(values)`,

  java: `import java.io.*;
import java.sql.*;

public class UserRepository {
    public String findUserRole(Connection conn, String username) throws SQLException {
        Statement stmt = conn.createStatement();
        String sql = "SELECT role FROM users WHERE username = '" + username + "'";
        ResultSet rs = stmt.executeQuery(sql);

        if (rs.next()) {
            String role = rs.getString("role");
            if (role == "ADMIN") {
                return "FULL_ACCESS";
            }
            return role;
        }
        return null;
    }

    public int parsePositivePort(String rawPort) {
        int port = Integer.parseInt(rawPort);
        return port;
    }
}`,
};
