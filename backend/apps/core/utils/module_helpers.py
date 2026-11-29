"""
Shared utilities for module endpoints
Handles authentication, guest mode, and project saving logic
Used by all parent module ViewSets (shear_connection, moment_connection, etc.)
"""
import logging
from typing import Optional, Dict, Any
from django.http import HttpRequest
from apps.core.models import Project
from apps.core.utils.api_errors import INTERNAL_ERROR_MESSAGE

logger = logging.getLogger(__name__)


def is_guest_user(request: HttpRequest) -> bool:
    """
    Check if the current user is a guest user.
    Guests don't send authentication tokens, so they are unauthenticated.
    
    Args:
        request: Django HTTP request object
        
    Returns:
        bool: True if user is guest, False otherwise
    """
    return not (hasattr(request, 'user') and request.user.is_authenticated)


def get_user_email(request: HttpRequest) -> Optional[str]:
    """
    Get user email from request (JWT token or user object).
    
    Args:
        request: Django HTTP request object
        
    Returns:
        str or None: User email if available, None otherwise
    """
    user_email = getattr(request.user, 'email', None)
    if not user_email and hasattr(request, 'auth') and isinstance(request.auth, dict):
        user_email = request.auth.get('email')
    return user_email


def save_to_project(
    project_id: int,
    user_email: str,
    inputs: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Save design inputs to a project in the database.

    The project's module was set when it was created, and Recent Projects opens it by that
    module id, so saving inputs must not change it.
    
    Args:
        project_id: ID of the project to update
        user_email: Email of the project owner (for verification)
        inputs: Design input parameters (JSON-serializable dict)
        
    Returns:
        dict: Result dictionary with 'saved', 'project_id', and optional 'error' keys
    """
    try:
        project = Project.objects.get(id=project_id, user_email=user_email)
        
        # Update project with latest inputs
        project.inputs_json = inputs
        project.save(update_fields=['inputs_json', 'updated_at'])
        
        return {
            'saved': True,
            'project_id': project_id
        }
    except Project.DoesNotExist:
        return {
            'saved': False,
            'project_id': project_id,
            'error': 'Project not found or access denied'
        }
    except Exception:
        logger.exception("Could not save the inputs to project %s", project_id)
        return {
            'saved': False,
            'project_id': project_id,
            'error': INTERNAL_ERROR_MESSAGE
        }


def handle_design_request(
    request: HttpRequest,
    inputs: Dict[str, Any],
    project_id: Optional[int],
    submodule_slug: str,
    module_name: Optional[str] = None
) -> Dict[str, Any]:
    """
    Handle authentication and project saving logic for design requests.
    This is a convenience function that combines guest checking and project saving.
    
    Args:
        request: Django HTTP request object
        inputs: Design input parameters
        project_id: Optional project ID to save to
        submodule_slug: URL slug of the sub-module
        module_name: Optional parent module name
        
    Returns:
        dict: Context dictionary with:
            - 'is_guest': bool
            - 'user_email': str or None
            - 'project_result': dict (if project_id provided)
    """
    is_guest = is_guest_user(request)
    user_email = get_user_email(request) if not is_guest else None
    
    context = {
        'is_guest': is_guest,
        'user_email': user_email,
        'project_result': None
    }
    
    # Handle project saving if project_id provided and user is authenticated
    if project_id:
        if is_guest:
            context['project_result'] = {
                'saved': False,
                'project_id': project_id,
                'error': 'Guest users cannot save to projects',
                'error_code': 'guest_not_allowed',
            }
        elif user_email:
            result = save_to_project(
                project_id=project_id,
                user_email=user_email,
                inputs=inputs,
            )
            if result.get('error') == 'Project not found or access denied':
                result['error_code'] = 'not_found'
            context['project_result'] = result
        else:
            context['project_result'] = {
                'saved': False,
                'project_id': project_id,
                'error': 'User email not found',
                'error_code': 'permission_denied',
            }
    
    return context


from rest_framework.response import Response
from rest_framework import status
from apps.core.tasks import run_design_calculation_task, run_report_generation_task
from apps.core.design_dictionary import fill_request_prefs
from apps.core.osdag_overrides import unknown_material_error, user_id_from_request
from apps.core.utils.api_errors import error_response
from apps.core.utils.cad_helpers import MAX_CAD_SECTIONS, SECTION_NAME_PATTERN, requested_sections


def _unknown_material_response(inputs, user_id):
    """400 response when a material grade cannot be resolved, else None."""
    error = unknown_material_error(inputs, user_id)
    if error:
        return error_response('bad_request', error, status.HTTP_400_BAD_REQUEST, success=False)
    return None


def _project_id_response(raw_project_id):
    """Normalize a design request's project id, or return a 400 for a malformed one."""
    if raw_project_id is None:
        return None, None
    if isinstance(raw_project_id, bool):
        value = None
    elif isinstance(raw_project_id, int):
        value = raw_project_id
    elif isinstance(raw_project_id, str) and raw_project_id.strip().isdigit():
        value = int(raw_project_id.strip())
    else:
        value = None
    if value is None or value <= 0:
        return None, error_response(
            'bad_request',
            'project_id must be a positive integer',
            status.HTTP_400_BAD_REQUEST,
            fields={'project_id': 'Expected a positive integer project id'},
            success=False,
        )
    return value, None


def trigger_async_design(module_name: str, submodule_slug: str, ServiceClass, request) -> Response:
    """
    Triggers asynchronous design calculations using Celery.
    """
    if not ServiceClass:
        return error_response('submodule_not_found', f'Sub-module {submodule_slug} not found', 404)

    inputs = request.data.get('inputs', request.data)
    user_id = user_id_from_request(request)
    project_id, project_error = _project_id_response(request.data.get('project_id'))
    if project_error is not None:
        return project_error
<<<<<<< HEAD

    # The frontend sends its `cadOptions` as `sections`; these decide which CAD parts the
    # single design+CAD task builds. Reject a malformed list here, not inside the task.
    raw_sections = request.data.get('sections')
    sections = None
    if raw_sections is not None:
        if (
            not isinstance(raw_sections, list)
            or not raw_sections
            or len(raw_sections) > MAX_CAD_SECTIONS
            or any(
                not isinstance(item, str) or not SECTION_NAME_PATTERN.fullmatch(item.strip())
                for item in raw_sections
            )
        ):
            return error_response(
                'bad_request',
                'sections must be a list of CAD section names',
                status.HTTP_400_BAD_REQUEST,
                fields={'sections': 'Expected a non-empty list of section names'},
                success=False,
            )
        sections = requested_sections(raw_sections)
=======
>>>>>>> 76860089e (Implement design submission with project ID handling and remove delayed saves)

    # The frontend sends its `cadOptions` as `sections`; these decide which CAD parts the
    # single design+CAD task builds. Reject a malformed list here, not inside the task.
    raw_sections = request.data.get('sections')
    sections = None
    if raw_sections is not None:
        if (
            not isinstance(raw_sections, list)
            or not raw_sections
            or len(raw_sections) > MAX_CAD_SECTIONS
            or any(
                not isinstance(item, str) or not SECTION_NAME_PATTERN.fullmatch(item.strip())
                for item in raw_sections
            )
        ):
            return error_response(
                'bad_request',
                'sections must be a list of CAD section names',
                status.HTTP_400_BAD_REQUEST,
                fields={'sections': 'Expected a non-empty list of section names'},
                success=False,
            )
        sections = requested_sections(raw_sections)

    # A bad request is a 400 here, with every bad key in `fields`, not a failed task later.
    input_model = getattr(ServiceClass, 'input_model', None)
    if input_model is not None:
        # The task fills the Additional Inputs the request lacks before it validates; so do we.
        input_model.validate_request(fill_request_prefs(inputs))

    material_error = _unknown_material_response(inputs, user_id)
    if material_error:
        return material_error

    context = handle_design_request(
        request=request,
        inputs=inputs,
        project_id=project_id,
        submodule_slug=submodule_slug,
        module_name=module_name
    )

    # An owned project must exist before the task is queued. A guest's project id is ignored
    # above (it never reaches save_to_project), so guest designs still work.
    project_result = context.get('project_result') or {}
    error_code = project_result.get('error_code')
    if error_code == 'not_found':
        return error_response(
            'not_found', 'Project not found or access denied',
            status.HTTP_404_NOT_FOUND, success=False,
        )
    if error_code == 'permission_denied':
        return error_response(
            'permission_denied', project_result.get('error') or 'You cannot save to this project',
            status.HTTP_403_FORBIDDEN, success=False,
        )

    task = run_design_calculation_task.delay(
        module_name=module_name,
        submodule_slug=submodule_slug,
        inputs=inputs,
        project_id=project_id if not context.get('is_guest') else None,
        user_email=context.get('user_email'),
        user_id=user_id,
        sections=sections,
    )
    
    response_data = {
        "success": True,
        "task_id": task.id,
        "status": "PENDING"
    }
    
    if context.get('project_result'):
        response_data['project_saved'] = context['project_result'].get('saved')
        if context['project_result'].get('project_id'):
            response_data['project_id'] = context['project_result']['project_id']
        if context['project_result'].get('error'):
            response_data['project_error'] = context['project_result']['error']
            
    return Response(response_data, status=status.HTTP_202_ACCEPTED)


def trigger_async_report(module_name: str, submodule_slug: str, module_id_map: dict, request) -> Response:
    """
    Triggers asynchronous LaTeX report generation using Celery.
    """
    module_id = module_id_map.get(submodule_slug) if module_id_map else submodule_slug
    if not module_id:
        return error_response('unsupported_report', f"Report generation is not supported for {module_name} sub-module '{submodule_slug}'", status.HTTP_400_BAD_REQUEST, success=False)

    input_values = request.data.get("input_values") or request.data.get("inputs")
    if not input_values:
        return error_response('missing_field', "input_values are required", status.HTTP_400_BAD_REQUEST, success=False)

    user_id = user_id_from_request(request)
    material_error = _unknown_material_response(input_values, user_id)
    if material_error:
        return material_error

    mapped_data = {
        "module_id": module_id,
        "input_values": input_values,
        "metadata": request.data.get("metadata"),
        "design_status": request.data.get("design_status", True),
        "logs": request.data.get("logs", []),
    }

    if "sections" in request.data:
        mapped_data["sections"] = request.data.get("sections")
    if "customization" in request.data:
        mapped_data["customization"] = request.data.get("customization")
    if "images" in request.data:
        mapped_data["images"] = request.data.get("images")

    task = run_report_generation_task.delay(mapped_data, user_id=user_id)
    
    return Response({
        "success": True,
        "task_id": task.id,
        "status": "PENDING"
    }, status=status.HTTP_202_ACCEPTED)


