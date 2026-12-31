"""Cycles settings shared by the saved project and the batch renderer."""
def configure(scene, profile):
    # width, sample ceiling, adaptive minimum, noise threshold, denoising quality
    settings = {
        'stunt': (1920, 40, 6, .052, 'HIGH'),
        'portrait': (1920, 80, 8, .036, 'HIGH'),
        'preview': (1280, 12, 4, .085, 'BALANCED'),
        'film': (1920, 64, 8, .043, 'HIGH'),
        'final': (1920, 128, 8, .03, 'HIGH'),
        'reference': (1920, 256, 0, 0., 'HIGH'),
        'legacy': (1280, 20, 6, .056, 'HIGH'),
    }
    if profile not in settings:
        raise ValueError(f'Unknown render profile {profile!r}, expected one of {tuple(settings)}')
    width, ceiling, minimum, threshold, quality = settings[profile]
    r, cy = scene.render, scene.cycles
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, width*9//16, 100
    r.use_persistent_data = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA' if profile == 'legacy' else 'RGB'
    r.image_settings.compression = 11 if profile == 'legacy' else 0
    cy.samples = ceiling
    cy.use_adaptive_sampling = bool(threshold)
    if threshold:
        cy.adaptive_threshold = threshold
        cy.adaptive_min_samples = minimum
    cy.denoising_quality = quality
    cy.denoising_prefilter = 'ACCURATE'
    cy.device = 'GPU'
    cy.use_denoising = True
    cy.denoiser = 'OPENIMAGEDENOISE'
    cy.denoising_use_gpu = True
    scene['tomass_profile'] = profile
