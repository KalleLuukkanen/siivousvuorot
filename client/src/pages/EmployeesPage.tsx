import { useEffect, useState } from "react";
import { CalendarX, Mail, UserPlus } from "lucide-react";
import { getEmployees, type Employee } from "../api/employees";
import Loading from "../components/Loading";
import { ABSENCE_REASON_LABELS, formatAbsencePeriod } from "../features/absences/absenceLabels";
import AddEmployeeForm from "../features/employees/AddEmployeeForm";

// Manager's list of cleaners with their coming week and their absences
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    // Ignore the answer if the page was left before it arrived (and StrictMode's double run)
    let ignore = false;
    getEmployees()
      .then((data) => !ignore && setEmployees(data))
      .catch(() => !ignore && setError("Työntekijöiden haku epäonnistui. Yritä myöhemmin uudelleen."));
    return () => {
      ignore = true;
    };
  }, []);

  const handleCreated = (created: Employee) => {
    // Keep the list alphabetical, like the server sorts it
    setEmployees((current) =>
      current ? [...current, created].sort((a, b) => a.name.localeCompare(b.name, "fi")) : [created],
    );
    setIsAdding(false);
    setNotice(`${created.name} lisätty. Hän voi kirjautua osoitteella ${created.email} ja antamallasi salasanalla.`);
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Työntekijät</h2>
        {!isAdding && (
          <button
            onClick={() => {
              setIsAdding(true);
              setNotice(null);
            }}
            className="flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-sm font-medium text-page hover:bg-sky-300"
          >
            <UserPlus size={16} aria-hidden="true" /> Lisää työntekijä
          </button>
        )}
      </div>
      {isAdding && <AddEmployeeForm onCreated={handleCreated} onCancel={() => setIsAdding(false)} />}
      {notice && (
        <p role="status" className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm">
          {notice}
        </p>
      )}
      <EmployeeList employees={employees} error={error} />
    </section>
  );
}

function EmployeeList({ employees, error }: { employees: Employee[] | null; error: string | null }) {
  if (error) {
    return (
      <p role="alert" className="text-red-300">
        {error}
      </p>
    );
  }
  if (!employees) return <Loading />;
  if (employees.length === 0) return <p className="text-muted">Ei työntekijöitä.</p>;

  return (
    <ul className="space-y-3" aria-label="Siivoojat">
      {employees.map((employee) => (
        <li key={employee.id} className="rounded-lg border border-line bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold">{employee.name}</h3>
              <a
                href={`mailto:${employee.email}`}
                className="mt-0.5 flex items-center gap-1.5 text-sm text-muted hover:text-accent"
              >
                <Mail size={14} aria-hidden="true" />
                {employee.email}
              </a>
            </div>
            <p className="text-sm text-muted">
              {employee.upcomingShiftCount} {employee.upcomingShiftCount === 1 ? "vuoro" : "vuoroa"} seuraavan 7
              päivän aikana
            </p>
          </div>

          {employee.absences.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-line pt-3" aria-label={`Poissaolot: ${employee.name}`}>
              {employee.absences.map((absence) => (
                <li key={absence.id} className="flex flex-wrap items-center gap-2 text-sm text-amber-300">
                  <CalendarX size={16} aria-hidden="true" />
                  {ABSENCE_REASON_LABELS[absence.reason]} · {formatAbsencePeriod(absence)}
                  {absence.hasStarted && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs">Poissa nyt</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
