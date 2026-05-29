import "./Progressbar.css";

function Progressbar({ progress, status }) {
  const colorClass =
    status === "complete" ? "bar--complete"
    : status === "failed" ? "bar--failed"
    : "bar--uploading";

  return (
    <div className="progress-track">
      <div
        className={`progress-bar ${colorClass}`}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export default Progressbar;
