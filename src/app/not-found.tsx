import Link from "next/link";
export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "system-ui", textAlign: "center", padding: 24 }}>
      <div>
        <h1 style={{ fontSize: 48, margin: 0, color: "#1557A5" }}>404</h1>
        <p>This page doesn’t exist.</p>
        <Link href="/dashboard">Go to dashboard</Link>
      </div>
    </main>
  );
}
