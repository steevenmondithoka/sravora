import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Trash2,
  Pencil,
  User,
  Users,
  X,
  ChevronRight,
} from "lucide-react";

const STATUS_BADGE = {
  pending: "border-white/15 bg-white/5 text-white/70",
  in_progress: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  submitted: "border-electric/40 bg-electric/15 text-blue-200",
  completed: "border-cyan/40 bg-cyan/15 text-cyan",
  revision_requested: "border-red-500/35 bg-red-500/10 text-red-200",
};

export function groupTasks(tasks = []) {
  const groups = new Map();

  for (const t of tasks) {
    let key;
    if (t.batchId) {
      key = `batch:${t.batchId}`;
    } else if (t.assignedInternship?._id && t.assignedStudent?._id) {
      const bucket = t.createdAt
        ? Math.floor(new Date(t.createdAt).getTime() / 10000)
        : 0;
      const creatorId = t.createdBy?._id || t.createdBy || "";
      key = `legacy:${t.title}::${t.assignedInternship._id}::${creatorId}::${bucket}`;
    } else {
      key = `single:${t._id}`;
    }

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        batchId: t.batchId || "",
        title: t.title,
        description: t.description,
        priority: t.priority,
        dueDate: t.dueDate,
        createdAt: t.createdAt,
        assignedInternship: t.assignedInternship || null,
        assignedEmployee: t.assignedEmployee || null,
        items: [],
      });
    }
    groups.get(key).items.push(t);
  }

  return Array.from(groups.values());
}

export default function GroupedTaskList({
  tasks = [],
  onApprove,
  onRevise,
  onDeleteItem,
  onDeleteGroup,
  onEditGroup,
  emptyMessage = "No tasks assigned yet.",
}) {
  const [selectedKey, setSelectedKey] = useState(null);

  const grouped = useMemo(() => groupTasks(tasks), [tasks]);
  const selectedGroup = useMemo(
    () => grouped.find((g) => g.key === selectedKey) || null,
    [grouped, selectedKey],
  );

  if (grouped.length === 0) {
    return (
      <p className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-6 text-sm text-white/55">
        {emptyMessage}
      </p>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {grouped.map((group) => {
          const isSingle =
            group.items.length === 1 &&
            !group.batchId &&
            !group.items[0]?.assignedInternship;
          const total = group.items.length;
          const completed = group.items.filter(
            (i) => i.status === "completed",
          ).length;
          const submitted = group.items.filter(
            (i) => i.status === "submitted",
          ).length;
          const pending = total - completed;
          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
          const singleItem = group.items[0];

          return (
            <div
              key={group.key}
              onClick={() => setSelectedKey(group.key)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedKey(group.key);
                }
              }}
              className="group cursor-pointer rounded-2xl border border-white/10 bg-[#0A0F1C] p-5 transition hover:border-electric/50 hover:bg-[#0D1426]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase text-cyan">
                      {group.priority}
                    </span>
                    {group.assignedInternship && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan/25 bg-cyan/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan">
                        <Layers className="h-3 w-3" />
                        {group.assignedInternship.title}
                      </span>
                    )}
                    {group.items.length === 1 && singleItem && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          STATUS_BADGE[singleItem.status] ||
                          STATUS_BADGE.pending
                        }`}
                      >
                        {singleItem.status.replace("_", " ")}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 text-base font-bold text-white">
                    {group.title}
                  </h3>

                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
                    {group.items.length === 1 && singleItem ? (
                      <>
                        {singleItem.assignedStudent && (
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-cyan" />
                            {singleItem.assignedStudent.fullName} (
                            {singleItem.assignedStudent.studentId})
                          </span>
                        )}
                        {singleItem.assignedEmployee && (
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-cyan" />
                            Employee: {singleItem.assignedEmployee.fullName}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white/80">
                        <Users className="h-3.5 w-3.5 text-cyan" />
                        {total} Students · {completed}/{total} Completed
                        {submitted > 0 ? ` · ${submitted} Submitted` : ""}
                        {pending > 0 ? ` · ${pending} Pending` : ""}
                      </span>
                    )}
                    {group.dueDate && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-white/45" />
                        Due {new Date(group.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-cyan group-hover:border-cyan/40">
                    <span>
                      {isSingle || group.items.length === 1
                        ? "View Details"
                        : "View Students"}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                  {onEditGroup && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditGroup(group);
                      }}
                      className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
                      title={
                        group.items.length > 1
                          ? "Edit task for all students"
                          : "Edit task"
                      }
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (group.items.length === 1) {
                        onDeleteItem(group.items[0]);
                      } else {
                        onDeleteGroup(group);
                      }
                    }}
                    className="rounded-lg bg-red-500/15 p-1.5 text-red-200 hover:bg-red-500/25"
                    title={
                      group.items.length > 1
                        ? "Delete task for all students"
                        : "Delete task"
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {group.items.length > 1 && (
                <div className="mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-electric to-cyan transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Task Details & Student Submissions Modal */}
      {selectedGroup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedGroup.title}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
        >
          <div
            onClick={() => setSelectedKey(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="portal-modal relative z-10 flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden p-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase text-cyan">
                    {selectedGroup.priority} Priority
                  </span>
                  {selectedGroup.assignedInternship && (
                    <span className="rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan">
                      {selectedGroup.assignedInternship.title}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-xl font-extrabold text-white">
                  {selectedGroup.title}
                </h3>
                {selectedGroup.description && (
                  <p className="mt-1.5 text-sm text-white/70">
                    {selectedGroup.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {onEditGroup && (
                  <button
                    type="button"
                    onClick={() => {
                      const g = selectedGroup;
                      setSelectedKey(null);
                      onEditGroup(g);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                )}
                {selectedGroup.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteGroup(selectedGroup)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Summary Bar */}
            <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-xl border border-white/10 bg-[#05070C] p-3">
                <p className="text-lg font-extrabold text-white">
                  {selectedGroup.items.length}
                </p>
                <p className="text-white/50">Total Assigned</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#05070C] p-3">
                <p className="text-lg font-extrabold text-blue-300">
                  {
                    selectedGroup.items.filter((i) => i.status === "submitted")
                      .length
                  }
                </p>
                <p className="text-white/50">Awaiting Review</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#05070C] p-3">
                <p className="text-lg font-extrabold text-cyan">
                  {
                    selectedGroup.items.filter((i) => i.status === "completed")
                      .length
                  }
                </p>
                <p className="text-white/50">Completed</p>
              </div>
            </div>

            {/* Student / Assignee List */}
            <div className="portal-scroll mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
              {selectedGroup.items.map((item) => (
                <div
                  key={item._id}
                  className="rounded-xl border border-white/10 bg-[#05070C] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-white">
                          {item.assignedStudent
                            ? item.assignedStudent.fullName
                            : item.assignedEmployee?.fullName || "Assignee"}
                        </p>
                        {item.assignedStudent?.studentId && (
                          <span className="font-mono text-xs text-cyan">
                            {item.assignedStudent.studentId}
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            STATUS_BADGE[item.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                      </div>

                      {item.assignedStudent?.email && (
                        <p className="mt-0.5 text-xs text-white/50">
                          {item.assignedStudent.email}
                        </p>
                      )}

                      {item.submissionDetails?.summary ? (
                        <div className="mt-2.5 rounded-lg border border-cyan/25 bg-cyan/5 p-3 text-xs text-white/85">
                          <p>
                            <strong className="text-cyan">
                              Student Submission:
                            </strong>{" "}
                            {item.submissionDetails.summary}
                          </p>
                          {item.submissionDetails.submissionUrl && (
                            <a
                              href={item.submissionDetails.submissionUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1.5 inline-flex items-center gap-1 font-semibold text-cyan hover:underline"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Open Submission Link</span>
                            </a>
                          )}
                          {item.submissionDetails.submittedAt && (
                            <p className="mt-1 text-[11px] text-white/45">
                              Submitted{" "}
                              {new Date(
                                item.submissionDetails.submittedAt,
                              ).toLocaleString()}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs italic text-white/40">
                          No submission uploaded yet.
                        </p>
                      )}

                      {item.reviewComments && (
                        <p className="mt-2 text-xs text-amber-200">
                          <strong>Review Note:</strong> {item.reviewComments}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {item.status !== "completed" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onApprove(item._id)}
                            className="rounded-lg bg-cyan px-3 py-1.5 text-xs font-bold text-[#05070C]"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onRevise(item._id)}
                            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:bg-white/5"
                          >
                            Revise
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Done</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item)}
                        className="rounded-lg bg-red-500/15 p-1.5 text-red-200 hover:bg-red-500/25"
                        title="Remove task for this student"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
