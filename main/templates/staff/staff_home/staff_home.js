
axios.defaults.xsrfHeaderName = "X-CSRFTOKEN";
axios.defaults.xsrfCookieName = "csrftoken";

//vue app
var app = Vue.createApp({
    delimiters: ["[[", "]]"],

    data() {return {chatSocket : "",
                    helpText : "Loading ...",
                    reconnecting : true,
                    working : false,
                    sessions : [],
                    sessions_full_admin : [],
                    sessions_full_admin_visible : false,
                    sessions_refreshing : false,
                    sessions_admin_refreshing : false,
                    user_id : {{request.user.id}},
                    confirm_modal_title : "",
                    confirm_modal_message : "",
                    confirm_modal_confirm_text : "Confirm",
                    confirm_modal_confirm_class : "btn-outline-primary",
                    confirm_modal_callback : null,
                    confirm_modal_is_open : false,
                }},
    methods: {
        handleSocketConnected(){
            //fire when socket connects
            app.closeConfirmModal();
            app.sessions_refreshing = true;
            app.sessions_admin_refreshing = app.sessions_full_admin_visible;
            Vue.nextTick(() => {
                app.sendGetSessions();
            });
        },

        takeMessage(data) {
           //process socket message from server

           //console.log(data);

           messageType = data.message.messageType;
           messageData = data.message.messageData;

            switch(messageType) {
                case "help_doc":
                    app.takeLoadHelpDoc(messageData);
                    break;
                case "create_session":
                    app.takeCreateSession(messageData);
                    break;
                case "get_sessions":
                    app.takeGetSessions(messageData);
                    break;
                case "get_sessions_admin":
                    app.takeGetSessionsAdmin(messageData);
                    break;
    
            }

            app.working = false;
        },

        sendMessage(messageType,messageText) {
            //send socket message to server

            app.chatSocket.send(JSON.stringify({
                    'messageType': messageType,
                    'messageText': messageText,
                }));
        },

        sendGetSessions(){
            //get list of sessions
            app.closeConfirmModal();
            app.sessions_refreshing = true;
            app.sendMessage("get_sessions",{});
        },

        takeGetSessions(messageData){
            //process list of sessions created by user
            app.sessions = messageData.sessions;
            app.sessions_refreshing = false;

            if(app.sessions_full_admin_visible)
            {
                app.sendGetSessionsAdmin();
            }
        },

        canDeleteSession(id){
            if (app.reconnecting || app.working || app.sessions_refreshing || app.sessions_admin_refreshing) {
                return false;
            }

            var userSession = app.sessions.find((s) => s.id === id);
            var adminSession = app.sessions_full_admin.find((s) => s.id === id);
            if (!userSession && !adminSession) {
                return false;
            }
            if ((userSession && userSession.locked) || (adminSession && adminSession.locked)) {
                return false;
            }

            return true;
        },

        sendDeleteSession(id){
            if (!app.canDeleteSession(id)) {
                return;
            }

            app.showConfirmModal(
                'Delete Session',
                'Delete session? This is not reversible.',
                'Delete',
                'btn-outline-danger',
                () => {
                    if (!app.canDeleteSession(id)) {
                        return;
                    }

                    //delete specified session
                    app.working = true;
                    app.sendMessage("delete_session",{"id" : id});
                }
            );
        },

        {%include "staff/staff_home/sessions_card_full_admin.js"%}
        {%include "staff/staff_home/sessions_card.js"%}
        {%include "js/help_doc.js"%}
        {%include "js/confirm_modal.js"%}
        
    },

    mounted(){
        var confirmModalEl = document.getElementById('confirmModal');
        if (confirmModalEl) {
            confirmModalEl.addEventListener('hidden.bs.modal', () => {
                this.hideConfirmModal();
            });
        }
    },

}).mount('#app');

{%include "js/web_sockets.js"%}
