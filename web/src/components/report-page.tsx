import { useEffect, useState } from 'react';

import { fetchReports } from '@/lib/api';
import type { StoredReport } from '#/report';

import { ReportView } from './report-view';
import { ScreenSkeleton } from './states';

// Reads the reports once, when the page opens: they change once a day.
export const ReportPage = () => {
  const [reports, setReports] = useState<readonly StoredReport[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchReports(controller.signal).then(setReports, () => {
      setReports([]);
    });
    return () => {
      controller.abort();
    };
  }, []);

  return reports === null ? (
    <ScreenSkeleton label="Loading the report" />
  ) : (
    <ReportView reports={reports} />
  );
};
