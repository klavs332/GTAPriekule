"""Camera negative Z, metres, Y up. Evaluated in jump.py after rig export."""
cuts = {
    1: 'BT • virs mākoņiem', 44: 'Lēmums', 67: 'Slieksnis',
    81: 'Atrāviens', 112: 'Brīvais kritiens', 140: 'Gredzens',
    155: 'Priekule zem kājām', 170: 'Rāviens', 185: 'NFS Priekule',
    207: 'Pēdējie metri', 240: 'Pieskāriens', 266: 'Tomass',
}


def path(f):
    elapsed = (f - 81) / 24
    dt = max(0., elapsed)
    # Port aft sill. Keep the two shoes on the sill until the supporting toe lifts.
    airspeed = 69.
    door = V((0., 790., -airspeed * elapsed))
    jet = door + V((2.26, 1.04, -11.))
    if f < 155:
        # Keep the jet's inertia at release, then shed horizontal speed under drag.
        forward = airspeed * (1. - exp(-.48 * dt)) / .48
        outward = 4.65 * (1. - exp(-.21 * dt)) / .21
        root = door + V((-outward, .95 + 1.82*dt - 4.905*dt*dt, airspeed*dt-forward))
        # One shoulder leads, the opposing leg arrests the bank. The pack remains above him.
        bank = -.74*bell(f, 103, 10.1) + .36*bell(f,124,10.) - .15*bell(f,148,8.)
        yaw = -pi/2 - .76*ease(f,81,106) + .73*ease(f,106,144)
        pitch = 1.74*ease(f,81,109) - .30*ease(f,109,130) - .21*ease(f,140,154)
        return root, rot(yaw,pitch,bank*ease(f,81,91)), jet

    # Elliptical cut to a low pass. Integrate the flare backwards so that position
    # and velocity match at line stretch and the feet do not skate after contact.
    remaining = max(0., (248-f)/24)
    shock = max(0., (180-f)/24)
    h = 1.43*remaining + 4.55*(remaining-.76*(1.-exp(-remaining/.76))) + 11.84*shock**2
    distance = 5.72*(remaining-.47*(1.-exp(-remaining/.47)))
    bank = .15*sin(.127*(f-189))*ease(f,168,181)*(1-ease(f,212,244))
    # A shallow S follows the street, away from the façade and the parked cars.
    x = 2.35 - .087*distance + .73*sin(distance*.47)*ease(distance,0,4)
    root = V((x, base+.95+h, 2.4-distance))
    yaw = .27 + .24*sin((f-173)*.083)*(1-ease(f,214,241)) + .77*ease(f,217,247)
    pitch = 1.136*(1-ease(f,156,176)) - .36*bell(f,180,4.7) + .122*bell(f,189,6.)
    return root, rot(yaw,pitch,bank), jet


def camera(f,root,q,jet,head):
    """Each shot has its own rail. Lens is Blender horizontal focal length in mm."""
    if f < 44:
        # Chase camera crosses the nacelle from a nose three-quarter to the port side.
        t = (f-1)/42
        rail = V((-26.-10.7*sin(1.81*t), 7.9-10.6*t, -37.+53.*t))
        axis = V((0.,.32,-4.1 + 8.6*t*t))
        return jet+rail, jet+axis, 35.2+1.6*t, -.16+.218*t, 8.
    if f < 67:
        # Watch him check the ground, then commit. Focus slightly in front of the head bone.
        t = (f-44)/22
        face = head + V((-.07,.072,-.015))
        rail = V((-1.117+.081*t,.032-.207*t,-.785+.885*t))
        return head+rail, face, 48.+4.*t, -.086+.088*t, 3.8
    if f < 81:
        # Skimming the leading shoe, with the opposite leg coiling for the push.
        t = (f-67)/13
        sill = jet + V((-2.26,-1.04,11.))
        return (sill+V((-1.04-.232*t,-.015+.115*t,.806-.51*t)),
                sill+V((.014,.228+.216*ease(t,.48,1),.027)), 35.-8.*t, -.123, 5.)
    if f < 112:
        # The rail dives with the stuntman, then drifts aft to frame the receding jet.
        t = (f-81)/30
        eye = root + V((-3.05-.72*t,-.16-2.51*t,1.532+4.171*t))
        axis = root + V((.12+.75*t,.038+.715*t,-1.22*t))
        return eye, axis, 30.-7.5*t, -.113+.34*t-.061*bell(f,84,1.8), 6.3
    if f < 140:
        # Fly alongside at terminal speed. Leave the leading hand room on screen.
        t = (f-112)/27
        eye = root + V((-1.63+.349*t,-2.35+1.01*t,-2.056+2.42*t))
        axis = root.lerp(head,.375+.492*t)
        return eye, axis, 29.+5.15*t, .48-.89*t, 5.1
    if f < 155:
        # A close insert in the actor's moving frame. The hand crosses the release ring.
        t = (f-140)/14
        wrist, ribs = (V(anchors[f-1][i]) - V((0,.95,0)) for i in (1,2))
        centre = ribs + V((-.125,-.021,.17))
        focus = centre.lerp(wrist,.18+.269*ease(f,145,152))
        # Follow the knuckles as they pull away from the torso.
        focus = focus.lerp(wrist+V((.016,.031,-.018)),ease(f,146,154))
        eye = root+q@V((-.656+.336*t,.411-.191*t,1.013-.17*t))
        return eye, root+q@focus, 38.+2.5*t, -.16+.23*t, 6.
    if f < 170:
        # Earth rotates into view over the opposite shoulder. Avoid the approaching lines.
        t = (f-155)/14
        eye = root+V((-1.61-.43*t,5.24-1.10*t,-2.27-1.17*t))
        return eye, root+V((-.74-.03*t,.12,.31)), 32., -.35+.27*t, 11.
    if f < 185:
        # Keep one continuous tilt through line stretch, with a damped rebound.
        t = (f-170)/14
        jerk = -.247*bell(f,177,1.6) + .108*bell(f,180,1.9)
        eye = root + V((-1.671+2.972*t,-4.32+.81*t+jerk,11.168-.472*t))
        return eye, root+V((.08,1.66+1.08*ease(f,170,178),-.32)), 24.7, .07-.129*t, 6.3
    if f < 207:
        # Print on the underside: track the wing centre, matching its crosswind displacement.
        t = (f-185)/21
        centre = root+V((.47*sin(f*.113),5.87,-1.13))
        eye = root+V((.167+2.16*t,-.278+.568*t,4.829-.825*t))
        return eye, centre, 26.1+1.67*t, -.12+.197*t, 7.
    if f < 240:
        # Let the shop and Getz rise from below the frame as the parachutist flares.
        t = (f-207)/32
        eye = V((7.02-1.024*t,.83-.614*t,5.994+.26*t))
        axis = root + V((-.279-.234*t,1.42-1.392*t,-.187))
        return eye, axis, 25.2+6.436*t, .115-.191*t, 6.
    if f < 266:
        # Impact at tyre height. The operator absorbs the blow a frame after the soles.
        t = (f-240)/25
        kick = -.062*bell(f,249,1.6)+.041*bell(f,252,1.82)
        eye = V((5.27-.631*t,.177+.126*t+kick,4.587-.389*t))
        axis = root+V((-.172,-.06-.184*ease(f,248,255),.015))
        return eye, axis, 29.+6.69*t, -.071+.08*t+.032*bell(f,249,1.81), 5.3
    # The camera rises a little later than he does. A pocket of negative space on
    # the left takes the title while the last glance settles on the driver.
    t = (f-266)/46
    settle = ease(f,275,302)
    eye = head+V((2.32-.898*t,.045-.387*t-.166*bell(f,274,4.3),1.797-1.413*t))
    axis = head+V((-.021-.124*settle,-.217+.269*t,.079+.312*settle-.085*ease(f,291,306)))
    return eye, axis, 38.+11.*t, .111-.13*t, 4.
