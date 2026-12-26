import React from 'react';
import { Database } from 'lucide-react';

export function DatabaseNotice({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <Database className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-amber-900">
            Neon PostgreSQL Not Connected
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            {message}
          </p>
          <div className="mt-3 rounded-xl border border-amber-200/80 bg-white/90 p-3 font-mono text-[11px] text-slate-700">
            <div>1. Create a free database at https://neon.tech</div>
            <div>2. Run SQL from db/schema.sql in the Neon SQL Editor</div>
            <div>3. Set DATABASE_URL in .env.local and restart the server</div>
          </div>
          <p className="mt-2 text-[11px] text-amber-700">
            Note: CloudWise intentionally does NOT use localStorage or in-memory
            arrays as a fake database.
          </p>
        </div>
      </div>
    </div>
  );
}
