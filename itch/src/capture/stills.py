# Renders the pages in itch/src into the still pictures of the itch page. Run from the project root (needs the server and Chrome, see cdp.py).
from shotlib import *
c=CDP()
for page,w,h,s,out in (('cover',630,500,1,'cover.png'),('banner',960,300,2,'banner.png'),('banner',960,300,1,'banner-960.png'),('embed-bg',1280,720,1,'embed-bg.png')):
    c.size(w,h,s); c.nav(WEB+'/itch/src/%s.html'%page,1.2); print(out,c.shot('itch/'+out))
