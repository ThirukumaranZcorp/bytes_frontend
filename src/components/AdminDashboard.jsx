import React, { useState, useEffect, useRef } from "react";
import Navbar from "./Navbar";
import Api from "../api/ApiIP";
import AdminNavbar from "./AdminNavbar"
import CreateNotification from "./CreateNotification";
import UpdatePayoutDay from "./UpdatePayoutDay";
import ChangeContributionAmount from "./ChangeContributionAmount"

export default function AdminDashboard() {
  const [userDetails, setUserDetails] = useState([]);
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [file, setFile] = useState(null);
  const Token = sessionStorage.getItem("authToken");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const togglePopup = () => setIsPopupOpen(!isPopupOpen);

  const [isPopupOpen2, setIsPopupOpen2] = useState(false);
  const togglePopup2 = () => setIsPopupOpen2(!isPopupOpen2);

  const [isPopupOpen3, setIsPopupOpen3] = useState(false);
  const togglePopup3 = () => setIsPopupOpen3(!isPopupOpen3);
  const [currency, setCurrency] = useState("PHP");

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 12;



  // Fetch users
  const fetchData = async () => {
    try {
      const response = await fetch(`${Api}/api/v1/show_details`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${Token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch users");

      const data = await response.json();
      setUserDetails(data);
    } catch (error) {
      console.error("Error fetching data:", error);
      alert("Something went wrong while fetching data.");
    }
  };

  useEffect(() => {
    fetchData();
  }, [isPopupOpen3]);

  useEffect(() => {
    transactionRequest.current += 1;
    setTransactions([]);
    setTransactionPage(1);
    setTransactionError("");
    setTransactionLoading(false);

    if (expandedUserId !== null && expandedUserId !== undefined) {
      fetchTransactions();
    }

    return () => {
      transactionRequest.current += 1;
    };
  }, [expandedUserId]);


  // Toggle accordion
  const toggleExpand = (userId, currency) => {
    if (transactionBusy.current) return;

    transactionRequest.current += 1;
    setTransactions([]);
    setTransactionPage(1);
    setTransactionError("");
    setExpandedUserId(expandedUserId === userId ? null : userId);
    setCurrency(currency)

    setFile(null); // Reset file when switching users
  };

  // Handle file change
  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  // Handle file upload
  const handleUpload = async (userId) => {
    if (!file) return alert("Please select a file to upload!");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("user_id", userId);

    try {
      const response = await fetch(`${Api}/api/v1/upload_user_file`, {
        method: "POST",
        headers: { Authorization: `Bearer ${Token}` },
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");
      alert("File uploaded successfully!");
      setFile(null);
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("Upload failed. Please try again.");
    }
  };

  const [transactions, setTransactions] = useState([]);

  const [transactionPage, setTransactionPage] = useState(1);

  const transactionTotalPages = Math.max(
    1,
    Math.ceil(
      transactions.reduce(
        (max, txn) => Math.max(max, Number(txn.month_count) || 0),
        0
      ) / 12
    )
  );

  const visibleTransactionPage = Math.min(
    transactionPage,
    transactionTotalPages
  );

  const transactionStart =
    (visibleTransactionPage - 1) * 12;

  const [transactionLoading, setTransactionLoading] = useState(false);
  const [transactionError, setTransactionError] = useState("");
  const transactionRequest = useRef(0);
  const transactionBusy = useRef(false);

  const transactionPageComplete = Array.from(
    { length: 12 },
    (_, i) => transactionStart + i + 1
  ).every((month) =>
    transactions.some(
      (txn) =>
        Number(txn.month_count) === month &&
        txn.status === "PAID"
    )
  );

  const handleNextTransactionPage = async () => {
    if (transactionBusy.current || transactionLoading) return;

    if (visibleTransactionPage < transactionTotalPages) {
      setTransactionPage(visibleTransactionPage + 1);
      return;
    }

    if (!transactionPageComplete || !expandedUserId) return;

    const requestId = ++transactionRequest.current;
    const nextPage = visibleTransactionPage + 1;

    transactionBusy.current = true;
    setTransactionLoading(true);
    setTransactionError("");

    try {
      const response = await fetch(
        `${Api}/api/v1/transactions/${expandedUserId}/next_page`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${Token}`,
          },
          body: JSON.stringify({ page: nextPage }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to open next transaction page"
        );
      }

      if (!Array.isArray(data.transactions)) {
        throw new Error("Invalid transaction response");
      }

      if (requestId !== transactionRequest.current) return;

      setTransactions(data.transactions);
      setTransactionPage(nextPage);
    } catch (error) {
      if (requestId === transactionRequest.current) {
        setTransactionError(error.message);
      }
    } finally {
      transactionBusy.current = false;

      if (requestId === transactionRequest.current) {
        setTransactionLoading(false);
      }
    }
  };


  // Fetch Transactions
  const fetchTransactions = async () => {
    if (!expandedUserId) return;

    const requestId = ++transactionRequest.current;

    setTransactionLoading(true);
    setTransactionError("");

    try {
      const response = await fetch(
        `${Api}/api/v1/transactions/${expandedUserId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${Token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch transactions");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid transaction response");
      }

      if (requestId !== transactionRequest.current) return;

      setTransactions(data);

      const pages = Math.max(
        1,
        Math.ceil(
          data.reduce(
            (max, txn) =>
              Math.max(max, Number(txn.month_count) || 0),
            0
          ) / 12
        )
      );

      setTransactionPage((page) => Math.min(page, pages));
    } catch (error) {
      if (requestId === transactionRequest.current) {
        setTransactionError(error.message);
      }
    } finally {
      if (requestId === transactionRequest.current) {
        setTransactionLoading(false);
      }
    }
  };





  const handleTransactionUpload = async () => {
    if (transactionBusy.current || transactionLoading) return;
    if (!file) return alert("Please select a file!");
    const formData = new FormData();
    formData.append("file", file);

    transactionBusy.current = true;
    setTransactionLoading(true);
    setTransactionError("");

    try {
      const response = await fetch(`${Api}/api/v1/upload_transactions/${expandedUserId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${Token}` }, // keep token
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");
      alert("Transaction file uploaded!");
      await fetchTransactions(); // reload after upload
    } catch (error) {
      console.error("Upload error:", error);
      setTransactionError("Transaction upload failed");
    } finally {
      transactionBusy.current = false;
      setTransactionLoading(false);
    }
  };

  useEffect(() => {
    if (userDetails.length > 0 ) {
      fetchData();
    }
  }, [isPopupOpen2]);



  function formatCurrency(value, currency) {
    if (
      value === null ||
      value === undefined ||
      String(value).trim() === ""
    ) {
      return "";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
      return "";
    }

    const currencyCode =
      typeof currency === "string"
        ? currency.trim().toUpperCase()
        : "";

    const formattedAmount = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

    if (!currencyCode) {
      return `${formattedAmount} (Currency unspecified)`;
    }

    if (!/^[A-Z]{3}$/.test(currencyCode)) {
      return `${formattedAmount} ${currencyCode}`;
    }

    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${formattedAmount} ${currencyCode}`;
    }
  }


  return (
    <>
      <AdminNavbar />
      <div className="bg-[#b61825] pt-32 md:pt-40 px-3 md:px-6 py-10">
        <h1 className="text-4xl font-bold text-white mb-6 text-center">
          Admin Dashboard
        </h1>

        {/* ==== Users Table with Accordion ==== */}
        <div className="bg-white shadow-md rounded-xl p-6 max-w-5xl mx-auto">
          <h2 className="text-2xl font-semibold mb-4">User Management</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm md:text-base">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border p-2">Name</th>

                  <th className="border p-2">Currency</th>
                  <th className="border p-2">Contribution Amount</th>
                  <th className="border p-2">Start Date</th>
                </tr>
              </thead>
              <tbody>
                {userDetails.length > 0 ? (
                  userDetails
                    .slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)
                    .map((user) => (
                    <React.Fragment key={user.id}>
                      <tr
                        className="text-center cursor-pointer hover:bg-gray-50"
                        onClick={() => toggleExpand(user.id , user.currency)}
                      >
                        <td className="border p-2">{user.name}</td>

                        <td className="border p-2">{user.currency}</td>

                        <td className="border p-2 font-bold">{user.contribution_amount}</td>
                        <td className="border p-2 font-bold">{user.start_date}</td>
                      </tr>

                      {expandedUserId === user.id && (
                        <tr>
                          <td colSpan="4" className="border p-4 bg-gray-50">

                            <div className="mt-10 bg-white shadow-md rounded-xl p-6 max-w-6xl mx-auto">
                              {/* User Details and File Upload */}
                              <div className="mt-10 bg-white shadow-md rounded-xl p-6 max-w-6xl mx-auto">

                                <div className="flex items-center justify-between p-4 ">
                                  {/* Left side - Title */}
                                  <h2 className="text-2xl font-semibold text-gray-800">User Details</h2>

                                  {/* Right side - Notification Button */}
                                  <button
                                    onClick={togglePopup}
                                    className="p-2 rounded-full bg-gray-100 hover:bg-blue-100 text-gray-700 hover:text-blue-600 transition-colors duration-200 focus:outline-none"
                                  >
                                    <i className="fas fa-bell text-2xl"></i>
                                  </button>
                                </div>
                                {/* <div className="mb-4">
                                  <p><strong>Name:</strong> {user.name}</p>
                                  <p><strong>Currency:</strong> {user.currency}</p>
                                  <p><strong>Contribution:</strong> {user.contribution_amount}</p>
                                  <p><strong>Start Date:</strong> {user.start_date}</p>
                                  <p><strong>Email:</strong> {user.email}</p>
                                  <p><strong>PayoutDate:</strong> {user.payout_day}</p>
                                  <p className="text-yellow-800 text-sm">Every payout date will be create remender nodification</p>
                                  <button
                                    className="mt-2 bg-blue-600 text-white px-3 py-2 rounded"
                                    onClick={togglePopup2}
                                  >Change payout Date</button>

                                </div> */}

                                <div className="mb-4">
                                  <p><strong>Name:</strong> {user.name}</p>
                                  <p><strong>Currency:</strong> {user.currency}</p>
                                  <p><strong>Contribution:</strong> {user.contribution_amount}</p>
                                  <p><strong>Start Date:</strong> {user.start_date}</p>
                                  <p><strong>Email:</strong> {user.email}</p>
                                  <p><strong>Payout Date:</strong> {user.payout_day}</p>
                                  <p className="text-yellow-800 text-sm">
                                    A reminder notification will be created two days before the payout date every month.
                                  </p>
                                  <div className="flex gap-5">
                                    <button
                                      className="mt-2 bg-blue-600 text-white px-3 py-2 rounded"
                                      onClick={togglePopup2}
                                    >
                                      Change Payout Date
                                    </button>
                                    <button
                                      className="mt-2 bg-blue-600 text-white px-3 py-2 rounded"
                                      onClick={togglePopup3}
                                    >
                                      Change Contribution Amount
                                    </button>
                                  </div>
                                </div>

                              </div>


                              <div className="mt-10 bg-white shadow-md rounded-xl p-6 max-w-6xl mx-auto">
                                <h2 className="text-2xl font-semibold mb-4">Transactions</h2>

                                <div className="flex gap-4 mb-4">
                                  <input type="file" accept=".csv" onChange={handleFileChange} />
                                  <button
                                    onClick={handleTransactionUpload}
                                    className="bg-green-600 text-white px-4 py-2 rounded"
                                  >
                                    Upload Transactions
                                  </button>
                                </div>

                                {/* <table className="w-full border-collapse text-sm md:text-base">
                                  <thead>
                                    <tr className="bg-gray-100">
                                      <th className="border p-2">Month</th>
                                      <th className="border p-2">Confirmation #</th>
                                      <th className="border p-2">Date</th>
                                      <th className="border p-2">From Account</th>
                                      <th className="border p-2">To Account</th>
                                      <th className="border p-2">Profit Amount</th>
                                      <th className="border p-2">Airdrop Amount</th>
                                      <th className="border p-2">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {transactions.length > 0 ? (
                                      transactions.map((t, idx) => (
                                        <tr key={idx} className="text-center">
                                          <td className="border p-2">{t.month_count}</td>
                                          <td className="border p-2">{t.confirmation_number}</td>
                                          <td className="border p-2">{t.month}</td>
                                          <td className="border p-2">{t.status ? t.from_account : ''}</td>
                                          <td className="border p-2">{t.to_account}</td>
                                          <td className="border p-2">{t.profit_amount}</td>
                                          <td className="border p-2">{t.airdrop_amount}</td>
                                          <td className="border p-2">{t.status}</td>
                                        </tr>
                                      ))
                                    ) : (
                                      <tr>
                                        <td colSpan="7" className="border p-2 text-gray-500">
                                          No transactions yet
                                        </td>
                                      </tr>
                                    )}
                                  </tbody>
                                </table> */}


                                <table className="w-full border-collapse text-sm md:text-base">
                                  <thead>
                                    <tr className="bg-gray-100">
                                      <th className="border p-2">S no</th>
                                      <th className="border p-2">Month</th>
                                      {/* <th className="border p-2">Date</th> */}
                                      <th className="border p-2">Bank Name</th>
                                      <th className="border p-2">Profit Amount</th>
                                      <th className="border p-2">Airdrop Amount</th>
                                      {/* <th className="border p-2">Service</th> */}
                                      <th className="border p-2">From Account</th>
                                      <th className="border p-2">To Account</th>
                                      <th className="border p-2">Confirmation Number</th>
                                      <th className="border p-2">Status</th>
                                    </tr>
                                  </thead>

                                  <tbody>
                                    {Array.from({ length: 12 }, (_, i) => {
      const monthNumber = transactionStart + i + 1;

      const txn = transactions.find(
        (item) => Number(item.month_count) === monthNumber
      );
                                      return (
                                        <tr key={monthNumber} className="text-center">
                                          {/* Always show S.No */}
                                          <td className="border p-2">{monthNumber}</td>

                                          {/* Other columns show only if data exists */}
                                          <td className="border p-2">{txn ? txn.month : ""}</td>
                                          {/* <td className="border p-2">{txn ? txn.date : ""}</td> */}
                                          <td className="border p-2">{txn ? txn.bank : ""}</td>

                                          {/* Profit Amount */}
					<td className="border p-2">
					  {txn &&
					  txn.profit_amount != null &&
					  formatCurrency(txn.profit_amount, txn.currency) !== "" ? (
					    <span
					      className={`whitespace-nowrap font-semibold ${
					        Number(txn.profit_amount) > 0
					          ? "text-green-600"
					          : "text-red-600"
					      }`}
					    >
					      {Number(txn.profit_amount) > 0
					        ? `+ ${formatCurrency(txn.profit_amount, txn.currency)}`
					        : formatCurrency(txn.profit_amount, txn.currency)}
					    </span>
					  ) : (
					    ""
					  )}
					</td>

                                          {/* ✅ Fixed Airdrop Amount */}
                                          <td className="border p-2">
                                            {txn && txn.airdrop_amount != null ? (
                                              <span
                                                className={`whitespace-nowrap font-semibold ${
                                                  txn.airdrop_amount > 0 ? "text-green-600" : "text-red-600"
                                                }`}
                                              >
                                                {txn.airdrop_amount > 0
                                                  ? `+ ${formatCurrency(txn.airdrop_amount, txn.currency)}`
                                                  : formatCurrency(txn.airdrop_amount, txn.currency)}
                                              </span>
                                            ) : (
                                              ""
                                            )}
                                          </td>

                                          <td className="border p-2">
                                            {txn && txn.status ? txn.from_account || " " : ""}
                                          </td>

                                          <td className="border p-2">{txn ? txn.to_account : ""}</td>
                                          <td className="border p-2">{txn ? txn.confirmation_number : ""}</td>

                                          {/* ✅ Status */}
                                          <td
                                            className={`border p-2 font-bold ${
                                              txn
                                                ? txn.status === "PAID"
                                                  ? "text-green-600"
                                                  : "text-red-600"
                                                : "text-red-600"
                                            }`}
                                          >
                                            {txn && txn.status ? txn.status : "Pending"}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>

<div className="flex flex-wrap items-center justify-center gap-4 py-4">
  <button
    type="button"
    disabled={visibleTransactionPage === 1 || transactionLoading}
    onClick={() =>
      setTransactionPage(visibleTransactionPage - 1)
    }
    className="px-4 py-2 border rounded disabled:opacity-50"
  >
    Prev
  </button>

  <span className="text-sm font-medium">
    Page {visibleTransactionPage} of {transactionTotalPages}
  </span>

  <button
    type="button"
    disabled={transactionLoading || (visibleTransactionPage >= transactionTotalPages && !transactionPageComplete)}
    onClick={handleNextTransactionPage}
    className="px-4 py-2 rounded bg-[#b61825] text-white disabled:opacity-50"
  >
    {transactionLoading ? "Loading..." : "Next"}
  </button>
</div>

{transactionError && (
  <p role="alert" className="text-red-600 text-center text-sm pb-3">
    {transactionError}
  </p>
)}


                              </div>

                            </div>

                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="border p-2 text-center text-gray-500">
                      No data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="flex justify-center items-center gap-4 mt-4">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => prev - 1)}
              className={`px-3 py-1 rounded ${currentPage === 1 ? 'bg-gray-300' : 'bg-blue-500 text-white'}`}
            >
              Prev
            </button>
            <span className="font-semibold">
              Page {currentPage} of {Math.ceil(userDetails.length / rowsPerPage)}
            </span>
            <button
              disabled={currentPage === Math.ceil(userDetails.length / rowsPerPage)}
              onClick={() => setCurrentPage((prev) => prev + 1)}
              className={`px-3 py-1 rounded ${currentPage === Math.ceil(userDetails.length / rowsPerPage) ? 'bg-gray-300' : 'bg-blue-500 text-white'}`}
            >
              Next
            </button>
          </div>

          </div>



        </div>
      </div>
      {/* Popup */}
      {isPopupOpen && (
        <div className="fixed inset-0 bg-black/70 bg-opacity-50 flex justify-center items-start pt-20 z-50">
          <div className="bg-white rounded shadow-lg w-126 relative">
            {/* Close button */}


            {/* Render the CreateNotification form */}
            <CreateNotification  user={expandedUserId} onCencel={()=> setIsPopupOpen(false)}/>
          </div>
        </div>
      )}

      {isPopupOpen2 && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative p-6 mx-4">
              {/* Close button */}
              <button
                onClick={togglePopup2}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 transition"
              >
                <i className="fas fa-times text-xl"></i>
              </button>

              {/* UpdatePayoutDay Form */}
              <UpdatePayoutDay userId={expandedUserId} />
            </div>
          </div>
      )}

      {isPopupOpen3 && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative p-6 mx-4">
              {/* Close button */}
              <button
                onClick={togglePopup3}
                className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 transition"
              >
                <i className="fas fa-times text-xl"></i>
              </button>

              {/* UpdatePayoutDay Form */}
              <ChangeContributionAmount userId={expandedUserId} />
            </div>
          </div>
      )}


    </>
  );
}
