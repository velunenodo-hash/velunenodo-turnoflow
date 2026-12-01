import { staffColor } from "../../lib/staffColors";

export function StaffDot({ staffId }: { staffId: number }) {
  return (
    <i
      aria-hidden="true"
      data-staff-color={staffId}
      className="staff-dot"
      style={{ backgroundColor: staffColor(staffId) }}
    />
  );
}

// Qué color es de quién.
export function StaffLegend({ staff }: { staff: { id: number; name: string }[] }) {
  if (staff.length === 0) return null;

  return (
    <ul data-testid="staff-legend" aria-label="Color de cada profesional" className="flex flex-wrap gap-x-4 gap-y-1">
      {staff.map((employee) => (
        <li key={employee.id} className="flex min-w-0 items-center gap-2 text-sm text-[var(--ui-muted)]">
          <StaffDot staffId={employee.id} />
          <span className="break-words">{employee.name}</span>
        </li>
      ))}
    </ul>
  );
}
