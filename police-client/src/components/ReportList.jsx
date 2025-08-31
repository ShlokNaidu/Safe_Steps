import React from "react";

function ReportList({ reports, resolveReport }) {
  return (
    <div className="flex flex-col gap-4 p-2 md:p-4 bg-white rounded-xl shadow-lg max-h-full overflow-y-auto">
      {reports.length === 0 && <p className="text-gray-500">No active reports</p>}
      {reports.map((report) => (
        <div
          key={report._id}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gray-100 p-3 rounded-lg"
        >
          <div className="mb-2 sm:mb-0">
            <h3 className="font-bold text-base md:text-lg">{report.name}</h3>
            <p className="text-sm break-words max-w-xs md:max-w-full">{report.description}</p>
          </div>
          <button
            onClick={() => resolveReport(report._id)}
            className="bg-green-600 text-white px-3 py-2 rounded-lg mt-2 sm:mt-0 w-full sm:w-auto hover:bg-green-700 hover:cursor-pointer text-sm md:text-base"
          >
            Resolved
          </button>
        </div>
      ))}
    </div>
  );
}

export default ReportList;
