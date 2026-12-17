(function () {
    "use strict";

    const app =
        window.BroosketApp || {};

    const API_URL =
        "https://broosket-api.354271744.workers.dev";

    function ensureAppReady() {
        return Boolean(
            document.body &&
            document.readyState !== "loading"
        );
    }

    function getCurrentUser() {
        try {
            if (
                window.BroosketAuth &&
                typeof window.BroosketAuth.getCurrentUser ===
                    "function"
            ) {
                return window.BroosketAuth.getCurrentUser();
            }

            const storedUser =
                localStorage.getItem(
                    "broosket-user"
                );

            if (!storedUser) {
                return null;
            }

            try {
                const parsedUser =
                    JSON.parse(storedUser);

                if (
                    parsedUser &&
                    typeof parsedUser === "object"
                ) {
                    return parsedUser;
                }
            } catch {
                return {
                    username: storedUser,
                    email: null
                };
            }
        } catch (error) {
            console.error(
                "Could not read the current user:",
                error
            );
        }

        return null;
    }

    function updateAccountUI() {
        const user =
            getCurrentUser();

        const loggedOutView =
            document.getElementById(
                "loggedOutView"
            );

        const loggedInView =
            document.getElementById(
                "loggedInView"
            );

        const accountName =
            document.getElementById(
                "accountName"
            );

        const accountEmail =
            document.getElementById(
                "accountEmail"
            );

        if (
            !loggedOutView ||
            !loggedInView
        ) {
            return false;
        }

        const isLoggedIn =
            Boolean(
                user &&
                user.username
            );

        loggedOutView.style.display =
            isLoggedIn
                ? "none"
                : "block";

        loggedInView.style.display =
            isLoggedIn
                ? "block"
                : "none";

        if (accountName) {
            accountName.textContent =
                isLoggedIn
                    ? user.username
                    : "Guest";
        }

        if (accountEmail) {
            accountEmail.textContent =
                isLoggedIn
                    ? user.email || ""
                    : "";
        }

        return isLoggedIn;
    }

    function openPanel() {
        const panel =
            document.getElementById(
                "customizePanel"
            );

        const settingsButton =
            document.getElementById(
                "settingsBtn"
            );

        if (!panel) {
            return false;
        }

        panel.classList.add("open");

        document.body.classList.add(
            "panelOpen"
        );

        if (settingsButton) {
            settingsButton.setAttribute(
                "aria-expanded",
                "true"
            );
        }

        updateAccountUI();

        return true;
    }

    function closePanel() {
        const panel =
            document.getElementById(
                "customizePanel"
            );

        const settingsButton =
            document.getElementById(
                "settingsBtn"
            );

        if (panel) {
            panel.classList.remove(
                "open"
            );
        }

        document.body.classList.remove(
            "panelOpen"
        );

        if (settingsButton) {
            settingsButton.setAttribute(
                "aria-expanded",
                "false"
            );
        }

        return true;
    }

    function toggleDropdown(
        id,
        arrow
    ) {
        const dropdown =
            document.getElementById(id);

        if (!dropdown) {
            return false;
        }

        const isOpen =
            dropdown.classList.toggle(
                "open"
            );

        if (arrow) {
            arrow.classList.toggle(
                "rotated",
                isOpen
            );

            arrow.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        }

        return isOpen;
    }

    function login(userData) {
        if (
            !userData ||
            typeof userData !== "object" ||
            typeof userData.username !==
                "string" ||
            !userData.username.trim()
        ) {
            return false;
        }

        let success = false;

        if (
            window.BroosketAuth &&
            typeof window.BroosketAuth.setCurrentUser ===
                "function"
        ) {
            success =
                window.BroosketAuth.setCurrentUser(
                    userData
                );
        }

        if (!success) {
            try {
                localStorage.setItem(
                    "broosket-user",
                    JSON.stringify({
                        username:
                            userData.username.trim(),

                        email:
                            userData.email || null
                    })
                );

                success = true;
            } catch (error) {
                console.error(
                    "Could not save the login:",
                    error
                );
            }
        }

        updateAccountUI();

        return success;
    }

    function clearLocalAccountData() {
        if (
            window.BroosketAuth &&
            typeof window.BroosketAuth.clearCurrentUser ===
                "function"
        ) {
            window.BroosketAuth.clearCurrentUser();
        }

        localStorage.removeItem(
            "broosket-user"
        );

        localStorage.removeItem(
            "broosket-account"
        );

        localStorage.removeItem(
            "broosket-token"
        );

        localStorage.removeItem(
            "user"
        );
    }

    function logout() {
        clearLocalAccountData();

        updateAccountUI();
        closePanel();

        return true;
    }

    function setAccountStatus(
        message,
        type
    ) {
        const statusElement =
            document.getElementById(
                "accountStatus"
            ) ||
            document.getElementById(
                "saveStatus"
            );

        if (!statusElement) {
            return;
        }

        statusElement.textContent =
            message;

        if (type === "error") {
            statusElement.style.color =
                "#ef4444";
        } else if (type === "success") {
            statusElement.style.color =
                "#22c55e";
        } else {
            statusElement.style.color =
                "var(--text)";
        }
    }

    async function deleteAccount() {
        const user =
            getCurrentUser();

        const token =
            localStorage.getItem(
                "broosket-token"
            );

        if (
            !user ||
            !user.username
        ) {
            setAccountStatus(
                "❌ You must be logged in.",
                "error"
            );

            return;
        }

        if (!token) {
            setAccountStatus(
                "❌ Your login session is missing. Log out and log in again.",
                "error"
            );

            return;
        }

        const confirmed =
            window.confirm(
                "Delete your Broosket account permanently? This cannot be undone."
            );

        if (!confirmed) {
            return;
        }

        const password =
            window.prompt(
                "Enter your password to confirm account deletion:"
            );

        if (
            typeof password !== "string" ||
            !password
        ) {
            setAccountStatus(
                "Account deletion cancelled.",
                "normal"
            );

            return;
        }

        const finalConfirmation =
            window.confirm(
                "Final warning: your account will be permanently deleted. Continue?"
            );

        if (!finalConfirmation) {
            return;
        }

        const deleteButton =
            document.getElementById(
                "deleteAccountBtn"
            );

        if (deleteButton) {
            deleteButton.disabled =
                true;
        }

        setAccountStatus(
            "🗑️ Deleting account...",
            "normal"
        );

        try {
            const response =
                await fetch(
                    `${API_URL}/delete-account`,
                    {
                        method: "DELETE",

                        headers: {
                            "Content-Type":
                                "application/json",

                            "Authorization":
                                `Bearer ${token}`
                        },

                        body:
                            JSON.stringify({
                                password
                            })
                    }
                );

            const responseText =
                await response.text();

            let data;

            try {
                data =
                    JSON.parse(
                        responseText
                    );
            } catch {
                throw new Error(
                    "The server returned an invalid response."
                );
            }

            if (
                !response.ok ||
                !data.success
            ) {
                throw new Error(
                    data.message ||
                    "Unable to delete the account."
                );
            }

            clearLocalAccountData();

            setAccountStatus(
                "✅ Account deleted.",
                "success"
            );

            updateAccountUI();
            closePanel();

            window.alert(
                "Your Broosket account was deleted."
            );

            window.location.href =
                "index.html";

        } catch (error) {
            console.error(
                "Account deletion failed:",
                error
            );

            setAccountStatus(
                `❌ ${
                    error.message ||
                    "Account deletion failed."
                }`,
                "error"
            );

        } finally {
            if (deleteButton) {
                deleteButton.disabled =
                    false;
            }
        }
    }

    function openBroosketEmbed() {
        const siteWindow =
            window.open(
                "about:blank",
                "_blank"
            );

        if (!siteWindow) {
            window.alert(
                "The new tab was blocked. Allow popups and try again."
            );

            return;
        }

        siteWindow.document.title =
            "Broosket";

        siteWindow.document
            .documentElement
            .style.width =
            "100%";

        siteWindow.document
            .documentElement
            .style.height =
            "100%";

        siteWindow.document
            .body
            .style.margin =
            "0";

        siteWindow.document
            .body
            .style.width =
            "100%";

        siteWindow.document
            .body
            .style.height =
            "100%";

        siteWindow.document
            .body
            .style.overflow =
            "hidden";

        siteWindow.document
            .body
            .style.background =
            "#000";

        const siteFrame =
            siteWindow.document
                .createElement(
                    "iframe"
                );

        siteFrame.src =
            window.location.href;

        siteFrame.title =
            "Broosket";

        siteFrame.style.display =
            "block";

        siteFrame.style.width =
            "100%";

        siteFrame.style.height =
            "100%";

        siteFrame.style.border =
            "0";

        siteFrame.setAttribute(
            "allow",
            "fullscreen; autoplay"
        );

        siteFrame.setAttribute(
            "allowfullscreen",
            ""
        );

        siteWindow.document
            .body
            .appendChild(
                siteFrame
            );
    }

    async function clearWebsiteData() {
        const warningOne =
            window.confirm(
                "WARNING 1 OF 3\n\nDelete all local Broosket data stored on this mirror?"
            );

        if (!warningOne) {
            return;
        }

        const warningTwo =
            window.confirm(
                "WARNING 2 OF 3\n\nThis deletes the local login, themes, settings, progress, custom tab settings, IndexedDB databases, caches, cookies, and service workers."
            );

        if (!warningTwo) {
            return;
        }

        const warningThree =
            window.confirm(
                "FINAL WARNING 3 OF 3\n\nThis cannot be undone unless progress was saved to the cloud.\n\nDelete everything?"
            );

        if (!warningThree) {
            return;
        }

        try {
            localStorage.clear();
            sessionStorage.clear();

            if (
                window.indexedDB &&
                typeof indexedDB.databases ===
                    "function"
            ) {
                const databases =
                    await indexedDB.databases();

                await Promise.all(
                    databases.map(
                        function (database) {
                            if (
                                !database.name
                            ) {
                                return Promise.resolve();
                            }

                            return new Promise(
                                function (resolve) {
                                    const request =
                                        indexedDB.deleteDatabase(
                                            database.name
                                        );

                                    request.onsuccess =
                                        resolve;

                                    request.onerror =
                                        resolve;

                                    request.onblocked =
                                        resolve;
                                }
                            );
                        }
                    )
                );
            }

            if ("caches" in window) {
                const cacheNames =
                    await caches.keys();

                await Promise.all(
                    cacheNames.map(
                        function (
                            cacheName
                        ) {
                            return caches.delete(
                                cacheName
                            );
                        }
                    )
                );
            }

            if (
                "serviceWorker" in navigator
            ) {
                const registrations =
                    await navigator
                        .serviceWorker
                        .getRegistrations();

                await Promise.all(
                    registrations.map(
                        function (
                            registration
                        ) {
                            return registration
                                .unregister();
                        }
                    )
                );
            }

            document.cookie
                .split(";")
                .forEach(
                    function (cookie) {
                        const cookieName =
                            cookie
                                .split("=")[0]
                                .trim();

                        if (!cookieName) {
                            return;
                        }

                        document.cookie =
                            `${cookieName}=; ` +
                            "expires=Thu, 01 Jan 1970 00:00:00 GMT; " +
                            "Max-Age=0; path=/";
                    }
                );

            window.alert(
                "All local Broosket data was deleted."
            );

            window.location.reload();

        } catch (error) {
            console.error(
                "Could not delete all website data:",
                error
            );

            window.alert(
                "Some website data could not be deleted."
            );
        }
    }

    function setupDropdowns() {
        const dropdownArrows =
            document.querySelectorAll(
                ".dropdownArrow"
            );

        dropdownArrows.forEach(
            function (arrow) {
                const dropdownId =
                    arrow.getAttribute(
                        "data-dropdown"
                    );

                if (!dropdownId) {
                    return;
                }

                function activateDropdown() {
                    toggleDropdown(
                        dropdownId,
                        arrow
                    );
                }

                arrow.addEventListener(
                    "click",
                    activateDropdown
                );

                arrow.addEventListener(
                    "keydown",
                    function (event) {
                        if (
                            event.key === "Enter" ||
                            event.key === " "
                        ) {
                            event.preventDefault();

                            activateDropdown();
                        }
                    }
                );
            }
        );
    }

    function setupSettingsPanel() {
        const settingsButton =
            document.getElementById(
                "settingsBtn"
            );

        const closeButton =
            document.getElementById(
                "closeBtn"
            ) ||
            document.querySelector(
                ".closeBtn"
            );

        const logoutButton =
            document.getElementById(
                "logoutBtn"
            );

        const deleteAccountButton =
            document.getElementById(
                "deleteAccountBtn"
            );

        const clearWebsiteDataButton =
            document.getElementById(
                "clearWebsiteDataBtn"
            );

        if (settingsButton) {
            settingsButton.addEventListener(
                "click",
                openPanel
            );
        }

        if (closeButton) {
            closeButton.addEventListener(
                "click",
                closePanel
            );
        }

        if (logoutButton) {
            logoutButton.addEventListener(
                "click",
                logout
            );
        }

        if (deleteAccountButton) {
            deleteAccountButton.addEventListener(
                "click",
                deleteAccount
            );
        }

        if (clearWebsiteDataButton) {
            clearWebsiteDataButton.addEventListener(
                "click",
                clearWebsiteData
            );
        }

        setupDropdowns();
    }

    function initialize() {
        if (!ensureAppReady()) {
            return;
        }

        setupSettingsPanel();
        updateAccountUI();
    }

    if (
        document.readyState ===
        "loading"
    ) {
        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );
    } else {
        initialize();
    }

    window.addEventListener(
        "broosket:authchange",
        updateAccountUI
    );

    window.addEventListener(
        "storage",
        function (event) {
            if (
                event.key ===
                    "broosket-user" ||
                event.key ===
                    "broosket-account" ||
                event.key ===
                    "broosket-token"
            ) {
                updateAccountUI();
            }
        }
    );

    window.BroosketApp =
        Object.assign(
            {},
            app,
            {
                updateAccountUI,
                openPanel,
                closePanel,
                toggleDropdown,
                login,
                logout,
                deleteAccount,
                openBroosketEmbed,
                clearWebsiteData,
                initialize
            }
        );

    window.updateAccountUI =
        updateAccountUI;

    window.openPanel =
        openPanel;

    window.closePanel =
        closePanel;

    window.toggleDropdown =
        toggleDropdown;

    window.login =
        login;

    window.logout =
        logout;

    window.deleteAccount =
        deleteAccount;

    window.openBroosketEmbed =
        openBroosketEmbed;

    window.clearWebsiteData =
        clearWebsiteData;
})();
