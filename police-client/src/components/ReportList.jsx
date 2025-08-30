import React from "react";

function ReportList({ reports, resolveReport }) {
  return (
    <div className="flex flex-col gap-4 p-4 bg-white rounded-xl shadow-lg max-h-full overflow-y-auto">
      {reports.length === 0 && <p className="text-gray-500">No active reports</p>}
      {reports.map((report) => (
        <div
          key={report._id}
          className="flex justify-between items-center bg-gray-100 p-3 rounded-lg"
        >
          <div>
            <h3 className="font-bold">{report.name}</h3>
            <p className="text-sm">{report.description}</p>
          </div>
          <button
            onClick={() => resolveReport(report._id)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-600 hover:cursor-pointer"
          >
            Resolved
          </button>
        </div>
      ))}
    </div>
  );
}

export default ReportList;
