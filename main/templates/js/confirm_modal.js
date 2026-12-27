/**
 * show confirmation modal
 * @param title : string
 * @param message : string
 * @param confirmText : string
 * @param confirmClass : string
 * @param callback : function
 */
showConfirmModal(title, message, confirmText, confirmClass, callback){
    this.confirm_modal_title = title;
    this.confirm_modal_message = message;
    this.confirm_modal_confirm_text = confirmText;
    this.confirm_modal_confirm_class = confirmClass;
    this.confirm_modal_callback = callback;

    var confirmModalEl = document.getElementById('confirmModal');
    if (confirmModalEl && typeof bootstrap !== "undefined" && bootstrap.Modal) {
        this.confirm_modal_is_open = true;
        bootstrap.Modal.getOrCreateInstance(confirmModalEl, {keyboard: false}).show();
    }
},

/**
 * immediately clear confirm modal callback and close modal if open
 */
closeConfirmModal(){
    this.confirm_modal_callback = null;

    var confirmModalEl = document.getElementById('confirmModal');
    if (!confirmModalEl || typeof bootstrap === "undefined" || !bootstrap.Modal) {
        this.confirm_modal_is_open = false;
        return;
    }

    var isOpen = Boolean(
        this.confirm_modal_is_open
        || (confirmModalEl.classList && confirmModalEl.classList.contains('show'))
    );
    this.confirm_modal_is_open = false;

    if (!isOpen) {
        return;
    }

    var modal = typeof bootstrap.Modal.getInstance === "function"
        ? bootstrap.Modal.getInstance(confirmModalEl)
        : null;
    if (!modal && typeof bootstrap.Modal.getOrCreateInstance === "function") {
        modal = bootstrap.Modal.getOrCreateInstance(confirmModalEl);
    }
    if (modal && typeof modal.hide === "function") {
        modal.hide();
    }
},

/**
 * execute confirm modal callback and close modal
 */
confirmModalAction(){
    var callback = this.confirm_modal_callback;
    this.closeConfirmModal();

    if (typeof callback === "function") {
        callback();
    }
},

/**
 * clear confirm modal callback when modal is hidden
 */
hideConfirmModal(){
    this.confirm_modal_callback = null;
    this.confirm_modal_is_open = false;
},
