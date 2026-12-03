export default function AdminLoading() {
  return (
    <div className="dash-loading" aria-hidden>
      <div className="dash-loading__bar" />
      <div className="dash-loading__line w-56" />
      <div className="dash-loading__line w-40" />
      <div className="dash-loading__block" />
      <div className="dash-loading__block short" />
    </div>
  );
}
