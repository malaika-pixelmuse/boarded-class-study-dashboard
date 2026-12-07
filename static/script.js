
function showMessage() {
    alert("Welcome to your Study Dashboard!");
}

// ===== REVISION MODE =====

// ===== REVISION MODE =====

document.addEventListener("DOMContentLoaded", function () {

    let remainingSeconds = 25 * 60;
    let timerInterval = null;

    const timerDisplay = document.getElementById("timerDisplay");
    const startButton = document.getElementById("startTimer");
    const pauseButton = document.getElementById("pauseTimer");
    const resetButton = document.getElementById("resetTimer");
    const completeButton = document.getElementById("completeRevision");
    const historyList = document.getElementById("revisionHistory");
    const clearHistoryButton = document.getElementById("clearRevisionHistory");

    // Load saved revision history
    let revisionHistory = JSON.parse(
        localStorage.getItem("revisionHistory") || "[]"
    );

    function saveHistory() {
        localStorage.setItem(
            "revisionHistory",
            JSON.stringify(revisionHistory)
        );
    }

    function renderHistory() {
        if (!historyList) return;

        historyList.innerHTML = "";

        if (revisionHistory.length === 0) {
            const emptyMessage = document.createElement("li");
            emptyMessage.textContent = "No completed sessions yet.";
            historyList.appendChild(emptyMessage);
            return;
        }

        revisionHistory.forEach(function (entry, index) {
            const item = document.createElement("li");

            const text = document.createElement("span");
            text.textContent = entry.subject + " — " + entry.chapter + " (Completed) ";

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.addEventListener("click", function () {
                if (confirm("Delete this revision record?")) {
                    revisionHistory.splice(index, 1);
                    saveHistory();
                    renderHistory();
                }
            });

            item.appendChild(text);
            item.appendChild(deleteButton);
            historyList.appendChild(item);
        });
    }

    if (clearHistoryButton) {
        clearHistoryButton.addEventListener("click", function () {
            if (revisionHistory.length === 0) {
                alert("Revision history is already empty.");
                return;
            }

            if (confirm("Are you sure you want to clear all revision history?")) {
                revisionHistory = [];
                saveHistory();
                renderHistory();
            }
        });
    }

    function updateTimer() {
        if (!timerDisplay) return;

        let minutes = Math.floor(remainingSeconds / 60);
        let seconds = remainingSeconds % 60;

        timerDisplay.textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0");
    }

    if (startButton) {
        startButton.addEventListener("click", function () {
            if (timerInterval !== null || remainingSeconds <= 0) return;

            timerInterval = setInterval(function () {
                remainingSeconds--;
                updateTimer();

                if (remainingSeconds <= 0) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    alert("Revision timer completed! Great work.");
                }
            }, 1000);
        });
    }

    if (pauseButton) {
        pauseButton.addEventListener("click", function () {
            clearInterval(timerInterval);
            timerInterval = null;
        });
    }

    if (resetButton) {
        resetButton.addEventListener("click", function () {
            clearInterval(timerInterval);
            timerInterval = null;
            remainingSeconds = 25 * 60;
            updateTimer();
        });
    }

    if (completeButton) {
        completeButton.addEventListener("click", function () {
            const subject = document.getElementById("revisionSubject").value.trim();
            const chapter = document.getElementById("revisionChapter").value.trim();

            if (!subject || !chapter) {
                alert("Please enter your subject and chapter first.");
                return;
            }

            revisionHistory.push({
                subject: subject,
                chapter: chapter
            });

            saveHistory();
            renderHistory();

            clearInterval(timerInterval);
            timerInterval = null;
            remainingSeconds = 25 * 60;
            updateTimer();

            document.getElementById("revisionSubject").value = "";
            document.getElementById("revisionChapter").value = "";

            alert("Revision session added to your history!");
        });
    }

    renderHistory();
    updateTimer();


                if (remainingSeconds <= 0) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    alert("Revision timer completed! Great work.");
                }
            }, 1000);
        });
    }

    if (pauseButton) {
        pauseButton.addEventListener("click", function () {
            clearInterval(timerInterval);
            timerInterval = null;
        });
    }

    if (resetButton) {
        resetButton.addEventListener("click", function () {
            clearInterval(timerInterval);
            timerInterval = null;
            remainingSeconds = 25 * 60;
            updateTimer();
        });
    }

    if (completeButton) {
        completeButton.addEventListener("click", function () {
            const subject = document.getElementById("revisionSubject").value.trim();
            const chapter = document.getElementById("revisionChapter").value.trim();

            if (!subject || !chapter) {
                alert("Please enter your subject and chapter first.");
                return;
            }

            const item = document.createElement("li");
            item.textContent = subject + " — " + chapter + " (Completed)";
            
            if (historyList.children.length === 1 &&
                historyList.textContent.includes("No completed sessions")) {
                historyList.innerHTML = "";
            }

            historyList.appendChild(item);

            clearInterval(timerInterval);
            timerInterval = null;
            remainingSeconds = 25 * 60;
            updateTimer();

            document.getElementById("revisionSubject").value = "";
            document.getElementById("revisionChapter").value = "";

            alert("Revision session added to your history!");
        });
    }

    updateTimer();


    // ===== PRACTICE MODE =====

    const submitPractice = document.getElementById("submitPractice");

    if (submitPractice) {
        submitPractice.addEventListener("click", function () {
            const subject = document.getElementById("practiceSubject").value;
            const result = document.getElementById("practiceResult");

            if (!subject) {
                alert("Please select a subject first.");
                return;
            }

            const q1 = document.querySelector('input[name="q1"]:checked');
            const q2 = document.querySelector('input[name="q2"]:checked');
            const blank1 = document.getElementById("blank1").value.trim().toLowerCase();

            if (!q1 || !q2 || !blank1) {
                alert("Please answer all three questions.");
                return;
            }

            let score = 0;

            if (q1.value === "b") score++;
            if (q2.value === "c") score++;
            if (blank1 === "print()" || blank1 === "print") score++;

            result.textContent =
                "Your Score: " + score + " / 3";

            if (score === 3) {
                result.textContent += " — Excellent work!";
            } else {
                result.textContent += " — Keep practising!";
            }
        });
    }


    // ===== SMART LECTURE FINDER =====

    const searchLecture = document.getElementById("searchLecture");

    if (searchLecture) {
        searchLecture.addEventListener("click", function () {
            const subject = document.getElementById("lectureSubject").value.trim();
            const topic = document.getElementById("lectureTopic").value.trim();
            const results = document.getElementById("lectureResults");

            if (!subject || !topic) {
                alert("Please select a subject and enter a topic.");
                return;
            }

            const searchQuery = subject + " " + topic + " lecture";
            const youtubeURL =
                "https://www.youtube.com/results?search_query=" +
                encodeURIComponent(searchQuery);

            results.innerHTML = "";

            const heading = document.createElement("h2");
            heading.textContent = "Lecture Results";
            results.appendChild(heading);

            const card = document.createElement("div");
            card.className = "lecture-result";

            const description = document.createElement("p");
            description.textContent = "YouTube lectures for " + subject + ": " + topic;

            const link = document.createElement("a");
            link.href = youtubeURL;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Watch Relevant Lectures on YouTube ↗";

            card.appendChild(description);
            card.appendChild(link);
            results.appendChild(card);
        });
    }

});
