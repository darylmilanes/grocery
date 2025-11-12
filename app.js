// Wait for the DOM to be fully loaded before running the app logic
document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Element Selectors ---
    const addForm = document.getElementById('add-form');
    const itemInput = document.getElementById('item-input');
    const listUI = document.getElementById('grocery-list');
    const clearBtn = document.getElementById('clear-checked-btn');

    // --- App State ---
    const localStorageKey = 'groceryApp.list';
    let list = [];

    // --- Functions ---

    /**
     * Loads the list from localStorage and renders it.
     */
    function loadList() {
        const listJSON = localStorage.getItem(localStorageKey);
        list = JSON.parse(listJSON) || [];
        renderList();
    }

    /**
     * Saves the current list state to localStorage.
     */
    function saveList() {
        localStorage.setItem(localStorageKey, JSON.stringify(list));
    }

    /**
     * Renders the entire grocery list to the DOM.
     * Sorts items to show unchecked first, then checked.
     */
    function renderList() {
        // Clear the existing list UI
        listUI.innerHTML = '';

        // Sort the list: unchecked items (checked: false) first, then checked (checked: true)
        list.sort((a, b) => a.checked - b.checked);

        // If the list is empty, show a message (optional)
        if (list.length === 0) {
            listUI.innerHTML = '<li class="empty-list-item">Your list is empty!</li>';
            // Simple styling for the empty message
            const style = document.createElement('style');
            style.innerHTML = `
                .empty-list-item {
                    text-align: center;
                    color: white;
                    padding: 2rem;
                    background: rgba(0,0,0,0.1);
                    border-radius: 0.75rem;
                }
            `;
            document.head.appendChild(style); // Add style to head
            return;
        }

        // Create and append each list item
        list.forEach(item => {
            const li = document.createElement('li');
            li.dataset.id = item.id; // Store ID for future reference
            if (item.checked) {
                li.classList.add('checked');
            }

            li.innerHTML = `
                <input type="checkbox" class="item-check" ${item.checked ? 'checked' : ''} aria-label="Mark ${item.text} as ${item.checked ? 'unchecked' : 'checked'}">
                <span class="item-text">${escapeHTML(item.text)}</span>
                <button class="delete-btn" aria-label="Delete ${item.text}">&times;</button>
            `;
            listUI.appendChild(li);
        });
    }

    /**
     * Handles the submission of the "Add Item" form.
     * @param {Event} e - The form submission event.
     */
    function addItem(e) {
        e.preventDefault(); // Prevent page reload
        const text = itemInput.value.trim();

        if (text === '') {
            return; // Do nothing if input is empty
        }

        const newItem = {
            id: Date.now(), // Simple unique ID
            text: text,
            checked: false
        };

        list.push(newItem);
        saveList();
        renderList();

        itemInput.value = ''; // Clear the input field
        itemInput.focus(); // Keep focus on input for quick adding
    }

    /**
     * Handles click events on the list (for checking and deleting).
     * Uses event delegation.
     * @param {Event} e - The click event.
     */
    function handleListClick(e) {
        const target = e.target;
        
        if (target.matches('.delete-btn')) {
            deleteItem(target);
        } else if (target.matches('.item-check')) {
            toggleCheck(target);
        }
    }

    /**
     * Deletes an item from the list.
     * @param {HTMLElement} deleteButton - The delete button that was clicked.
     */
    function deleteItem(deleteButton) {
        const li = deleteButton.closest('li');
        const id = parseInt(li.dataset.id);
        
        // Filter out the item to be deleted
        list = list.filter(item => item.id !== id);
        
        saveList();
        renderList();
    }

    /**
     * Toggles the "checked" state of an item.
     * @param {HTMLElement} checkbox - The checkbox that was clicked.
     */
    function toggleCheck(checkbox) {
        const li = checkbox.closest('li');
        const id = parseInt(li.dataset.id);
        
        const item = list.find(item => item.id === id);
        if (item) {
            item.checked = !item.checked;
            saveList();
            renderList(); // Re-render to apply class and sorting
        }
    }

    // Inline edit handling (dblclick and double-tap)
    let _lastTap = 0;

    function handleListDoubleClick(e) {
        // Only trigger when double-clicking the text span or the li
        const target = e.target.closest('li');
        if (!target) return;
        startEditForListItem(target);
    }

    function handleListTouchStart(e) {
        const now = Date.now();
        const timeSince = now - _lastTap;
        const targetLi = e.target.closest('li');
        if (!targetLi) return;

        // If two taps within 350ms, treat as double-tap
        if (timeSince > 0 && timeSince <= 350) {
            e.preventDefault();
            startEditForListItem(targetLi);
        }
        _lastTap = now;
    }

    function startEditForListItem(li) {
        // Prevent multiple editors
        if (li.querySelector('.edit-input')) return;

        const id = parseInt(li.dataset.id);
        const item = list.find(it => it.id === id);
        if (!item) return;

        const textSpan = li.querySelector('.item-text');
        const origText = item.text;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'edit-input';
        input.value = origText;
        input.setAttribute('aria-label', `Edit ${origText}`);

        // Replace the span with the input
        textSpan.replaceWith(input);
        input.focus();
        input.select();

        function finishEdit(save) {
            const newVal = input.value.trim();
            if (save && newVal !== '') {
                item.text = newVal;
                saveList();
            }
            // Re-render to restore DOM (and sorting)
            renderList();
        }

        function onKeyDown(ev) {
            if (ev.key === 'Enter') {
                finishEdit(true);
            } else if (ev.key === 'Escape') {
                finishEdit(false);
            }
        }

        input.addEventListener('keydown', onKeyDown);
        input.addEventListener('blur', () => finishEdit(true));
    }

    /**
     * Clears all items from the list that are marked as "checked".
     */
    function clearChecked() {
        const uncheckedItems = list.filter(item => !item.checked);
        
        // Optional: Confirm before deleting
        // This is tricky as alert/confirm are bad UX. 
        // For simplicity, we'll just clear them.
        // In a real app, you'd build a custom modal.
        
        if (list.length > uncheckedItems.length) {
            list = uncheckedItems;
            saveList();
            renderList();
        }
    }

    /**
     * A simple utility to escape HTML and prevent XSS.
     * @param {string} str - The string to escape.
     */
    function escapeHTML(str) {
        return str.replace(/[&<>"']/g, function(match) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[match];
        });
    }

    // --- Event Listeners ---
    addForm.addEventListener('submit', addItem);
    listUI.addEventListener('click', handleListClick);
    listUI.addEventListener('dblclick', handleListDoubleClick);
    listUI.addEventListener('touchstart', handleListTouchStart);
    clearBtn.addEventListener('click', clearChecked);

    // --- Initial Load ---
    loadList();

});