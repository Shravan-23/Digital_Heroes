export default function DashboardLoading() {
  return (
    <div className="dash-loading" aria-hidden>
      <div className="dash-loading__bar" />
      <div className="dash-loading__line w-48" />
      <div className="dash-loading__line w-72" />
      <div className="dash-loading__block" />
      <div className="dash-loading__block short" />
    </div>
  );
}
