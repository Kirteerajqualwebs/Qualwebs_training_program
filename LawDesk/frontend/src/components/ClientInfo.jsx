export default function ClientInfo({initials , name}) {
  
  return (
    <div className="client-info d-flex align-items-center gap-2">
      <div className="client-avatar">{initials}</div>
    
      <span className="client-name">{name}</span>
    </div>
  );
}
