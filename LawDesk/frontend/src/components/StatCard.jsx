export default function StatCard({ title, value, description }) {
  
  return (
    <div className="card stat-card h-100">
      <div className="card-body p-4">
        <p className="stat-card-label text-uppercase mb-2 fw-semibold text-[#E2E8EC]">{title}</p>
        <h3 className="stat-card-value fw-bold mb-2">{value}</h3>
        <small className="stat-card-description">{description}</small>
      </div>
    </div>
  );
}
