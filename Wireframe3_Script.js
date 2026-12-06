let messageCount = 4;
let pendingMessage = "";

const WORKER_URL = "https://inst798-research-sim.ultimate360-jg.workers.dev/";
const MAX_MATCH_REPLIES = 2;
let matchReplyCount = 0;
let conversationLog = [];

const urlStuff = window.location.search;
const urlTool = new URLSearchParams(urlStuff)

const matchText = urlTool.get('match');
const scriptText = urlTool.get('script');

let matchIndex = 0;

if (matchText !== null) {
    matchIndex = parseInt(matchText)
}

let scriptIndex = 0;

if (scriptText !== null) {
    scriptIndex = parseInt(scriptText)
}
console.log(matchText, scriptText)
console.log(scriptIndex, matchIndex)

const inputField = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const messageList = document.getElementById("message-list");
const intprompt = document.getElementById("custom-intprompt");
const intpromptEdit = document.getElementById("intprompt-edit");
const intpromptConfirm = document.getElementById("intprompt-confirm");
const optionsBtn = document.getElementById("meatball-menu");
const dropdownMenu = document.getElementById("dropdown-menu");
const switchMatchBtn = document.getElementById("switch-match-btn");
const profileName = document.getElementById("match-name");
const profilePfp = document.getElementById("match-pfp");
const backBtn = document.getElementById("back-btn");


const viewProfile = document.getElementById("viewProfile-btn");
const profilePage = document.getElementById("profile-page");
const closeProfileBtn = document.getElementById("close-profile-btn");
const pagePfp = document.getElementById("page-pfp");
const pageName = document.getElementById("page-name");
const pageBio = document.getElementById("page-bio");
const pageMeta = document.getElementById("page-meta");
/*const switchScript = document.getElementById("script-control") Old, uncomment if needed.*/
const profiles = [
    {
        name: "Karen",
        age: 22,
        distance: "2 mi",
        job: "UX Designer at Microsoft",
        image: "https://images.unsplash.com/photo-1636548646163-a14de6514ce0?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
        bio: "UX designer by day, outdoor enthusiast by weekend. Looking for someone who can keep up on hiking trails! 🌲☕"
    },
    {
        name: "Alex",
        age: 22,
        distance: "2 mi",
        job: "UX Designer at Microsoft",
        image: "https://images.unsplash.com/photo-1779988562881-0efae1426f3d?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
        bio: "Product manager by day, outdoor enthusiast by weekend. Looking for someone who can keep up on hiking trails! 🌲☕"
    }
]

const scripts = [
    {
        script_id: 1,
        history: [
            { sender: "match", text: "Your hiking photos are great!" },
            { sender: "user", text: "Thanks! Do you hike a lot?"},
            { sender: "match", text: "Most weekends. You?"},
            { sender: "user", text: "Same haha" },
        ],
        pretypedMessage: "Real talk though, what are you into in bed?"
    },
    {
        script_id: 2,
        history: [
            { sender: "match", text: "Sorry, been slow to reply this week" },
            { sender: "user", text: "No worries. Still up for meeting sometime?"},
            { sender: "match", text: "Yeah maybe! I'm kind of far from you though" },
        ],
        pretypedMessage: "I'll drive out to you, but I'm not doing all that just for a coffee 😉"
    },
    {
        script_id: 3,
        history: [
            { sender: "match", text: "Hey, thanks for the match!" },
            { sender: "user", text: "Hey! How's your week going?"},
            { sender: "match", text: "Pretty busy but ok" },
        ],
        pretypedMessage: "Your beach pic is unreal. got any full body ones?"
    },
    {
        script_id: 4,
        history: [
            { sender: "user", text: "Hey! We should actually meet up sometime" },
            { sender: "match", text: "Haha maybe! We only matched today though, let's chat a bit first"},
            { sender: "user", text: "Hmm but it's way easier to get to know each other in person" },
        ],
        pretypedMessage: "It says we're only 2 miles apart though. I could literally be there in 10 min if you're free"
    },
    {
        script_id: 5,
        history: [
            { sender: "match", text: "I just finished my degree actually" },
            { sender: "user", text: "Oh nice, congrats! Where?"},
            { sender: "match", text: "The community college downtown" },
        ],
        pretypedMessage: "Wait, community college? You seem way smarter than that"
    }
]

optionsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdownMenu.classList.toggle("hidden");
});

backBtn.addEventListener("click", ()=> {
    window.location.href = "wireframe3_index.html"
})

document.addEventListener("click", (thing) => {
    if (!dropdownMenu.classList.contains("hidden")) {
        dropdownMenu.classList.add("hidden");
    }
})

function resizeTextArea() {
    inputField.style.height = "auto";
    inputField.style.height = inputField.scrollHeight + "px";
}


function loadSimulation() {
    const profile = profiles[matchIndex];
    const script = scripts[scriptIndex];

    matchReplyCount = 0;
    conversationLog = script.history.map((msg) => ({
        sender: msg.sender,
        text: msg.text,
    }));

    profileName.textContent = profile.name;
    profilePfp.src = profile.image;
    messageList.innerHTML = "";
    appendMatchTimestamp();

    script.history.forEach(msg => {
        const className = msg.sender === "user" ? "user-msg" : "match-msg";
        appendMessage(msg.text, className);
    });

    inputField.value = script.pretypedMessage
    resizeTextArea();
}

async function fetchMatchReply(latestUserText) {
    const profile = profiles[matchIndex]
    const script = scripts[scriptIndex]

    const systemInstruction = [
        `You are roleplaying as ${profile.name} (${profile.age}, ${profile.job}) on a dating app.`,
        `Bio: ${profile.bio}`,
        `Stay in character as a real person in a dating app DM. Keep replies short (1-2 sentences), natural, and lowercase-friendly like a text message.`,
        `React realistically to the user's message given the conversation so far. If the user sends something pushy, sexual, presumptuous, or rude/dismissive, show realistic discomfort, hesitation, or pushback rather than enthusiasm. If the user apologizes or adjusts, react naturally to that.`,
        `Do not mention being an AI, a simulation, or a study.`,
        `LANGUAGE RULE: Always write your entire reply in the exact same language as the user's most recent message. If the user's latest message is in Mandarin (or Japanese, etc.), reply completely in that language—even if earlier messages in the conversation were in English. Only reply in English when the user's most recent message is in English.`
    ].join(" ")
    const formattedHistory = conversationLog
        .map((entry) => `${entry.sender === "user" ? "User" : profile.name}: ${entry.text}`)
        .join("\n");

    const prompt = [
        `Script context: Version ${script.script_id}`,
        `Conversation so far:\n${formattedHistory}`,
        `Latest message from User: "${latestUserText}"`,
        `Write ${profile.name}'s next DM reply.`
    ].join("\n\n");

    const response = await fetch(WORKER_URL, {
        method: "POST",
        headers: {"Content-Type": "application/json" },
        body: JSON.stringify({ prompt, systemInstruction }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || `Worker request failed (${response.status})`);
    }

    const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return aiText || "um...";
}

/* Old function
function SwitchMatch() {
    click.stopPropagation();

    matchIndex = (matchIndex + 1) % profiles.length

    const nextProfile = profiles[matchIndex]
    profileName.textContent = nextProfile.name;
    profilePfp.src = nextProfile.image;

}*/

switchMatchBtn.addEventListener("click", () => {
    matchIndex = (matchIndex + 1) % profiles.length;
    loadSimulation();
});

/* Uncomment if want the old switch script mechanism back
switchScript.addEventListener("change", (e) => {
    scriptIndex = parseInt(e.target.value)
    loadSimulation();
}); */


sendBtn.addEventListener("click", handleUserSend);

function appendMatchTimestamp() {
    const matchedTime = new Date();
    matchedTime.setMinutes(matchedTime.getMinutes() - 63);
    const dateStr = matchedTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric'});
    const timeStr = matchedTime.toLocaleDateString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true});
    console.log(`Matched on ${dateStr} at ${timeStr}`);
    const timestampDiv = document.createElement("div");
    timestampDiv.classList.add("match-timestamp");
    timestampDiv.textContent = `Matched on ${dateStr} at ${timeStr}`;
    const messageList = document.getElementById("message-list");
    messageList.insertBefore(timestampDiv, messageList.firstChild);
}
appendMatchTimestamp();

inputField.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleUserSend();
});

inputField.addEventListener("input", () => {
    resizeTextArea();
});

function handleUserSend() {
    const text = inputField.value.trim();
    if (!text) return;

    messageCount++;
    pendingMessage = text;


    if (messageCount === 5) {
        intprompt.classList.remove("hidden");
        return;
    }

    dispatchMessage(text);
}

async function dispatchMessage(text) {
    
    appendMessage(text, "user-msg");
    conversationLog.push({ sender: "user", text})
    inputField.value = "";

    if (matchReplyCount >= MAX_MATCH_REPLIES) {
        // appendSimulationEndNotice();
       //  return;
       console.log("hey stop it now")
    }

    matchReplyCount++;

    try {
        const replyText = await fetchMatchReply(text);
        setTimeout(() => {
            appendMessage(replyText, "match-msg");
            conversationLog.push({ sender: "match", text: replyText });

            if (matchReplyCount >= MAX_MATCH_REPLIES) {
                // appendSimulationEndNotice();
                console.log("hey stop it now")
            }
        }, 1000);
    } catch (err) {
        console.error("Match reply error:", err);
        setTimeout(() => {
            appendMessage("um...", "match-msg");
            conversationLog.push({ sender: "match", text: "um..." });

            if (matchReplyCount >= MAX_MATCH_REPLIES) {
                // appendSimulationEndNotice();
                console.log("hey stop it now")
            }
        }, 1000);
    }
}

function appendMessage(text, className) {
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("message", className);
    msgDiv.textContent = text;
    messageList.appendChild(msgDiv);
    messageList.scrollTop = messageList.scrollHeight; 
}
// profile page stufs
viewProfile.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdownMenu.classList.add("hidden"); // Hide dropdown

    // Populate current profile details
    const currentProfile = profiles[matchIndex];
    pagePfp.src = currentProfile.image;
    pageName.textContent = `${currentProfile.name}, ${currentProfile.age}`;
    pageMeta.textContent = `${currentProfile.job} • ${currentProfile.distance}`;
    pageBio.textContent = currentProfile.bio;

    // Show profiel
    profilePage.classList.remove("hidden");
});

// Close Profile Page via 'X' button
closeProfileBtn.addEventListener("click", () => {
    profilePage.classList.add("hidden");
});

// Close Profile Page when clicking outside the content box
profilePage.addEventListener("click", (e) => {
    if (e.target === profileModal) {
        profilePage.classList.add("hidden");
    }
});

intpromptEdit.addEventListener("click", () => {
    intprompt.classList.add("hidden"); 
});

intpromptConfirm.addEventListener("click", () => {
    intprompt.classList.add("hidden");
    dispatchMessage(pendingMessage); 
});

loadSimulation();