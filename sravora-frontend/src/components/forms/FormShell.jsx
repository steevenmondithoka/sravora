import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { submitForm } from "../../services/formService.js";
import Button from "../ui/Button.jsx";

const input =
  "mt-1.5 w-full rounded-lg border border-white/15 bg-ink px-3.5 py-2.5 text-base text-white placeholder:text-white/35 outline-none transition focus:border-electric focus:ring-2 focus:ring-electric/25 aria-[invalid=true]:border-red-500";

export default function FormShell({
  type,
  schema,
  fields,
  submitLabel,
  successTitle,
  successText,
  defaultValues = {},
  presetField,
}) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues });

  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (presetField?.name && presetField?.value) {
      setValue(presetField.name, presetField.value, { shouldValidate: true });
    }
  }, [presetField, setValue]);

  const onSubmit = async (data) => {
    setStatus(null);
    try {
      await submitForm(type, data);
      setStatus({ ok: true });
      reset();
    } catch (e) {
      setStatus({
        ok: false,
        msg: e.userMessage || "Something went wrong. Please try again.",
      });
    }
  };

  if (status?.ok) {
    return (
      <motion.div
        role="status"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-2xl border border-cyan/40 bg-cyan/10 p-8"
      >
        <CheckCircle2 className="h-8 w-8 text-cyan" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-extrabold text-white">
          {successTitle}
        </h2>
        <p className="mt-2 text-white/75">{successText}</p>
        <Button
          variant="secondary"
          className="mt-6"
          onClick={() => setStatus(null)}
        >
          Send another
        </Button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {fields.map((f) => {
        const err = errors[f.name];
        const id = `f-${type}-${f.name}`;
        const d = err ? `${id}-err` : f.hint ? `${id}-hint` : undefined;
        const common = {
          id,
          "aria-invalid": !!err,
          "aria-describedby": d,
          className: input,
          ...register(f.name),
        };
        return (
          <div key={f.name}>
            <label htmlFor={id} className="text-sm font-semibold text-white">
              {f.label}
              {f.required ? (
                <span aria-hidden="true" className="text-red-400">
                  {" "}
                  *
                </span>
              ) : (
                <span className="font-normal text-white/45"> (optional)</span>
              )}
            </label>
            {f.type === "textarea" ? (
              <textarea rows={f.rows || 5} {...common} />
            ) : f.type === "select" ? (
              <select {...common}>
                <option value="" className="bg-navy text-white">
                  Select…
                </option>
                {f.options.map(([v, l]) => (
                  <option key={v} value={v} className="bg-navy text-white">
                    {l}
                  </option>
                ))}
              </select>
            ) : f.type === "file" ? (
              <input
                type="file"
                accept={f.accept}
                {...common}
                className={`${input} cursor-pointer file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-electric file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white`}
              />
            ) : (
              <input type={f.type} autoComplete={f.auto} {...common} />
            )}
            {err ? (
              <p id={`${id}-err`} className="mt-1.5 text-sm text-red-400">
                {err.message}
              </p>
            ) : (
              f.hint && (
                <p id={`${id}-hint`} className="mt-1.5 text-sm text-white/50">
                  {f.hint}
                </p>
              )
            )}
          </div>
        );
      })}

      {status && !status.ok && (
        <p
          role="alert"
          className="flex gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {status.msg}
        </p>
      )}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full disabled:opacity-60 sm:w-auto"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Sending…
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}
