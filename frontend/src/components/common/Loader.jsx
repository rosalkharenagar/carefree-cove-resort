export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-resort-sand border-t-resort-darkgreen" />
      <p className="text-sm text-resort-muted">{label}</p>
    </div>
  );
}
