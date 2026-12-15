"""Browser access for a single, explicitly paired SullyOS site."""
from urllib.parse import urlsplit


def site_origin(value):
    if not isinstance(value, str):
        raise ValueError('请粘贴打开 SullyOS 的网页地址。')
    url = urlsplit(value.strip())
    host = url.hostname
    local = host in ('localhost', '127.0.0.1', '::1')
    if (not host or url.username is not None or url.password is not None
            or any(c in url.netloc for c in '*\\%') or any(c.isspace() for c in url.netloc)
            or not (url.scheme == 'https' or (local and url.scheme == 'http'))):
        raise ValueError('请使用 SullyOS 的 HTTPS 网页地址，或本机 http://localhost:端口。')
    host = '[' + host + ']' if ':' in host else host.encode('idna').decode('ascii')
    port = url.port
    default = 443 if url.scheme == 'https' else 80
    return f'{url.scheme}://{host}' + (f':{port}' if port != default and port is not None else '')


def browser_endpoint(inner, origin):
    """Apply CORS only after the caller has checked the private MCP path."""
    from starlette.middleware.cors import CORSMiddleware
    from starlette.responses import Response

    async def checked(scope, receive, send):
        if scope['type'] == 'http':
            headers = scope.get('headers', [])
            origins = [v for k, v in headers if k == b'origin']
            if origins and origins != [origin.encode('ascii')]:
                return await Response(status_code=403)(scope, receive, send)
            # The SDK's ordinary origin list is shared with non-browser clients.
            # Consume only this validated site and leave Host and auth checks intact.
            scope = dict(scope, headers=[(k, v) for k, v in headers if k != b'origin'])
        return await inner(scope, receive, send)

    return CORSMiddleware(checked, allow_origins=[origin], allow_methods=['POST'],
                          allow_headers=['Content-Type', 'MCP-Protocol-Version', 'Mcp-Session-Id'],
                          expose_headers=['Mcp-Session-Id', 'MCP-Protocol-Version'], max_age=300)
