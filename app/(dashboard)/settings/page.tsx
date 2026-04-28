export default function SettingsPage() {
  return (
    <div className="rounded-lg border bg-card p-4">
      <h2 className="font-medium">Settings</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Configure `NEXTAUTH_SECRET`, `PGRST_JWT_SECRET`, and `POSTGREST_URL` in your
        environment before starting the app.
      </p>
    </div>
  );
}
