import { HEADING_CELL, HEADINGS } from './projects-layout';

// The table's column headings, the same in the table and its skeleton.
export const ProjectsHead = () => (
  <thead>
    <tr>
      {HEADINGS.map((heading) => (
        <th key={heading} scope="col" className={HEADING_CELL}>
          {heading === 'Actions' ? <span className="sr-only">{heading}</span> : heading}
        </th>
      ))}
    </tr>
  </thead>
);
