'''
websocket session list
'''
from asgiref.sync import sync_to_async
from datetime import datetime
from asgiref.sync import sync_to_async

import json
import logging
import pytz

from django.core.serializers.json import DjangoJSONEncoder
from django.conf import settings
from django.core.exceptions import ObjectDoesNotExist
from django.db.models import Q

from main.consumers import SocketConsumerMixin
from main.consumers import StaffSubjectMixin

from main.models import Session
from main.globals import create_new_session_parameterset

class StaffHomeConsumer(SocketConsumerMixin, StaffSubjectMixin):
    '''
    websocket session list
    '''    
    
    async def delete_session(self, event):
        '''
        delete specified session
        '''
        logger = logging.getLogger(__name__) 
        logger.info(f"Delete Session {event}")

        self.user = self.scope["user"]
        logger.info(f"User {self.user}")

        message_text = event["message_text"]

        status = await delete_session(message_text["id"], self.user)

        logger.info(f"Delete Session success: {status}")

        #build response
        message_data = {}
        message_data["sessions"] = await sync_to_async(get_session_list_json)(self.user)

        message = {}
        message["messageType"] = "get_sessions"
        message["messageData"] = message_data

        # Send message to WebSocket
        await self.send(text_data=json.dumps({'message': message,}, cls=DjangoJSONEncoder))

    async def create_session(self, event):
        '''
        create a new session
        '''
        logger = logging.getLogger(__name__) 
        logger.info(f"Create Session {event}")

        self.user = self.scope["user"]
        logger.info(f"User {self.user}")

        await sync_to_async(create_new_session)(self.user)
        
        #build response
        message_data = {}
        message_data["sessions"] = await sync_to_async(get_session_list_json)(self.user)

        message = {}
        message["messageType"] = event["type"]
        message["messageData"] = message_data

        # Send message to WebSocket
        await self.send(text_data=json.dumps({'message': message,}, cls=DjangoJSONEncoder))
    
    async def get_sessions(self, event):
        '''
        return a list of sessions
        '''
        logger = logging.getLogger(__name__) 
        logger.info(f"Get Sessions {event}")   

        self.user = self.scope["user"]
        logger.info(f"User {self.user}")     

        #build response
        message_data = {}
        message_data["sessions"] = await sync_to_async(get_session_list_json)(self.user)

        message = {}
        message["messageType"] = event["type"]
        message["messageData"] = message_data

        # Send message to WebSocket
        await self.send(text_data=json.dumps({'message': message,}, cls=DjangoJSONEncoder))
    
    async def get_sessions_admin(self, event):
        '''
        return a list of all sessions
        '''
        logger = logging.getLogger(__name__) 
        logger.info(f"Get Sessions Admin {event}")   

        self.user = self.scope["user"]
        logger.info(f"User {self.user}")     

        #build response
        message_data = {}
        message_data["sessions_admin"] = await sync_to_async(get_session_list_admin_json)(self.user)

        message = {}
        message["messageType"] = event["type"]
        message["messageData"] = message_data

        # Send message to WebSocket
        await self.send(text_data=json.dumps({'message': message,}, cls=DjangoJSONEncoder))


def create_new_session(auth_user):
    '''
    create an emtpy session and return it
    '''
    
    session = Session()

    session.parameter_set = create_new_session_parameterset()
    session.start_date = datetime.now(pytz.UTC)
    session.creator = auth_user

    session.save()

    logger = logging.getLogger(__name__) 
    logger.info(f"Create New Session {session}")

    return session

def get_session_list_json(usr):
    '''
    get list of sessions created by usr
    usr: auth user
    '''

    #list of created and collaborated sessions
    session_list_1 = usr.sessions.all()
    session_list_2 = usr.sessions_b.all()

    return list(Session.objects.filter(soft_delete=False)
                               .filter(Q(id__in=session_list_1) | Q(id__in=session_list_2)) \
                               .values('title', 'id', 'locked', 'start_date', 'creator__id', 'creator__first_name', 'creator__last_name'))

def get_session_list_admin_json(usr):
    '''
    get list of all sessions if admin
    '''
    if usr.is_staff:
        return list(Session.objects.filter(soft_delete=False) \
                              .order_by('-start_date') \
                              .values('title', 'id', 'locked', 'creator__last_name', 'creator__first_name', 'start_date'))
    else:
        return []

@sync_to_async
def delete_session(id_, user):
    '''
    delete specified session
    param: id_ {int} session id
    '''

    logger = logging.getLogger(__name__)   

    try:
        session = Session.objects.get(id=id_)

        #check ownership
        if session.creator != user and not user.is_staff:
            logger.warning("delete_session: invalid user")
            return

        #check locked status and atomically delete/soft-delete only if unlocked
        if settings.DEBUG:
            deleted_count, _ = Session.objects.filter(id=id_, locked=False).delete()
            if deleted_count == 0:
                logger.warning(f"delete_session: session {id_} is locked")
                return False
        else:
            updated_count = Session.objects.filter(id=id_, locked=False).update(soft_delete=True)
            if updated_count == 0:
                logger.warning(f"delete_session: session {id_} is locked")
                return False

        logger.info(f"Delete Session {id_}")
        return True
    except ObjectDoesNotExist:
        logger.warning(f"Delete Session, not found: {id}")
        return False

@sync_to_async
def get_session(id_):
    '''
    return session with specified id
    param: id_ {int} session id
    '''
    session = None
    logger = logging.getLogger(__name__)

    try:        
        session = Session.objects.get(id=id_)
        return session.json()
    except ObjectDoesNotExist:
        logger.warning(f"get_session session, not found: {id_}")
        return {}
    