// @ts-check
// Types shared by the settings page modules. Nothing here runs.

/**
 * The plugin's settings as GET /Plugins/{id}/Configuration returns them; see
 * EditorsChoicePlugin/Configuration/PluginConfiguration.cs. EditorUserId is null when no
 * user is chosen. HeroContentMaxWidth is a string for a moment while the form writes it.
 * @typedef {object} PluginConfiguration
 * @property {string | null} EditorUserId
 * @property {string} FrontendInjectionMethod
 * @property {boolean} DoScriptInject
 * @property {boolean} FileTransformation
 * @property {boolean} ShowRandomMedia
 * @property {string} Mode
 * @property {number} RandomMediaCount
 * @property {number} MinimumRating
 * @property {number} MinimumCriticRating
 * @property {number} MaximumParentRating
 * @property {number} MaximumParentRatingSubscore
 * @property {string[]} FilteredLibraries
 * @property {string[]} SelectedCollections
 * @property {boolean} EnableAutoplay
 * @property {boolean} ShowAutoplayButton
 * @property {number} AutoplayInterval
 * @property {boolean} ShowPlayButton
 * @property {boolean} ShowNavigationArrows
 * @property {string} NewTimeLimit
 * @property {number} MixedFavouritesCount
 * @property {number} MixedNewCount
 * @property {number} MixedCollectionsCount
 * @property {number} MixedRandomCount
 * @property {string} MixedOrder
 * @property {boolean} MixedFillWithRandom
 * @property {boolean} AvoidRepeats
 * @property {boolean} ShowDescription
 * @property {boolean} HideOnTvLayout
 * @property {boolean} UseHeroLayout
 * @property {string} TransitionEffect
 * @property {number} TransitionDurationMs
 * @property {boolean} EnableBackgroundMotion
 * @property {boolean} EnableThemeVideos
 * @property {boolean} EnableBackgroundDimming
 * @property {number} BackgroundDimmingPercent
 * @property {string} HeroBackdropPosition
 * @property {boolean} ReduceImageSize
 * @property {number} BannerHeight
 * @property {string} BannerHeightMode
 * @property {number} BannerCustomHeight
 * @property {number} BannerViewportHeight
 * @property {boolean} BannerSubtractHeader
 * @property {string} MobileBannerHeightMode
 * @property {number} MobileBannerCustomHeight
 * @property {number} MobileBannerViewportHeight
 * @property {string} TitleFont
 * @property {string} MetadataFont
 * @property {string} DescriptionFont
 * @property {string} ButtonFont
 * @property {boolean} EnableSelectionCache
 * @property {number} SelectionRefreshMinutes
 * @property {boolean} ShowPlayed
 * @property {string} OpeningSlideType
 * @property {boolean} OpeningSlideContinue
 * @property {string | null} OpeningSlideMediaId
 * @property {string | null} OpeningSlideMediaName
 * @property {string} OpeningSlideEyebrow
 * @property {string} OpeningSlideTitle
 * @property {string} OpeningSlideBody
 * @property {string} OpeningSlideAlignment
 * @property {string} OpeningSlideBackgroundType
 * @property {string | null} OpeningSlideBackgroundItemId
 * @property {string | null} OpeningSlideBackgroundItemName
 * @property {string | null} OpeningSlideBackgroundUrl
 * @property {string | null} OpeningSlidePrimaryButtonText
 * @property {string | null} OpeningSlidePrimaryButtonUrl
 * @property {string | null} OpeningSlideSecondaryButtonText
 * @property {string | null} OpeningSlideSecondaryButtonUrl
 * @property {boolean} OpeningSlideUseCustomButtonStyles
 * @property {string} OpeningSlidePrimaryButtonBackgroundColor
 * @property {string} OpeningSlidePrimaryButtonTextColor
 * @property {number} OpeningSlidePrimaryButtonOpacity
 * @property {string} OpeningSlideSecondaryButtonBackgroundColor
 * @property {string} OpeningSlideSecondaryButtonTextColor
 * @property {number} OpeningSlideSecondaryButtonOpacity
 * @property {boolean} UseCustomPlayButtonColors
 * @property {string} PlayButtonBackgroundColor
 * @property {string} PlayButtonTextColor
 * @property {string} HeroContentAlignment
 * @property {string} MobileContentAlignment
 * @property {string} HeroContentVerticalPosition
 * @property {number | string} HeroContentMaxWidth
 * @property {string} HeroPosterMode
 * @property {string} HeroPosterSize
 * @property {boolean} MobileHidePoster
 * @property {string} HeroFrameStyle
 * @property {number} HeroCornerRadius
 * @property {string} HeroBackdropImageType
 * @property {number} HeroBackdropFocusX
 * @property {number} HeroBackdropFocusY
 * @property {number} HeroBackdropBlur
 * @property {number} HeroBackdropBrightness
 * @property {number} HeroBackdropSaturation
 * @property {string} HeroScrimStyle
 * @property {string} HeroScrimColor
 * @property {number} HeroScrimStrength
 * @property {boolean} UseHeroAccentColor
 * @property {string} HeroAccentColor
 * @property {string} HeroTitleDisplay
 * @property {string} HeroTitleSize
 * @property {boolean} UseCustomTextColors
 * @property {string} HeroTitleColor
 * @property {string} HeroTextColor
 * @property {string} HeroTextShadow
 * @property {boolean} ShowTagline
 * @property {string[]} HeroMetadataFields
 * @property {string} HeroMetadataSeparator
 * @property {number} HeroMaxGenres
 * @property {number} HeroOverviewMaxLines
 * @property {string} HeroOverviewSize
 * @property {boolean} MobileHideDescription
 * @property {boolean} ShowInfoButton
 * @property {boolean} ShowTrailerButton
 * @property {string} HeroButtonShape
 * @property {string} HeroButtonVariant
 * @property {string} HeroButtonSize
 * @property {boolean} ShowResumeProgress
 * @property {string} TransitionEasing
 * @property {number} TransitionEasingX1
 * @property {number} TransitionEasingY1
 * @property {number} TransitionEasingX2
 * @property {number} TransitionEasingY2
 * @property {string} BackgroundMotionIntensity
 * @property {number} ThemeVideoStartDelaySeconds
 * @property {boolean} PauseOnHover
 * @property {string} HeroIndicatorStyle
 * @property {string} HeroIndicatorPosition
 * @property {string} HeroArrowStyle
 * @property {string} HeroCustomCss
 * @property {string | null} Heading
 * @property {string | null} PlayButtonText
 */

/**
 * A title shown in the live preview: from the library, or built-in sample artwork.
 * @typedef {object} PreviewItem
 * @property {string} name
 * @property {string} [tagline]
 * @property {string} [type]
 * @property {number} [rating]
 * @property {number} [critic]
 * @property {number} [year]
 * @property {number} [runtimeMinutes]
 * @property {number} [episodes]
 * @property {string} [official]
 * @property {string[]} [genres]
 * @property {string} description
 * @property {string} [scene] CSS background drawn in place of artwork.
 * @property {string} [logoUrl]
 * @property {string} [posterUrl]
 * @property {Record<string, string>} [images] Backdrop, Thumb, and Primary image URLs.
 * @property {{ season: number, episode: number, percent: number, remainingMinutes: number }} [resume]
 */

/**
 * @typedef {object} PageState
 * @property {PluginConfiguration | null} config
 * @property {boolean} loaded
 * @property {boolean} loading
 * @property {string} activeTab
 * @property {Map<string, string | boolean>} baseline Saved value of each tracked control.
 * @property {string} previewDevice "desktop" or "mobile".
 * @property {number} previewIndex
 * @property {PreviewItem[] | null} previewItems
 * @property {{ collections: boolean, libraries: boolean, ratings: boolean, users: boolean }} rendered
 */

/**
 * Most of the form's controls are inputs, selects and textareas, and the page reads them
 * through the same few properties, so field() returns this blend unless told otherwise.
 * @typedef {HTMLInputElement & Pick<HTMLSelectElement, "add" | "options" | "selectedOptions" | "selectedIndex">} FormField
 */

/**
 * The functions each feature module adds to the page; index.js checks every factory's
 * result against this list.
 * @typedef {object} PageFeatures
 *
 * tabs.js
 * @property {() => string | null} readStoredTab
 * @property {(name: string | null | undefined, focus?: boolean) => void} selectTab
 * @property {(event: KeyboardEvent) => void} handleTabKeydown
 * @property {() => void} updateStickyLayout
 * @property {() => void} updateSavePill
 * @property {() => void} startLayoutTracking
 * @property {() => void} stopLayoutTracking
 *
 * dirty-state.js
 * @property {(reset?: boolean) => void} captureBaseline
 * @property {() => void} refreshDirtyState
 * @property {() => void} discardChanges
 *
 * metadata-fields.js
 * @property {(selected: unknown) => void} renderMetadataFields
 * @property {(order: string[]) => void} orderMetadataFields
 * @property {() => void} syncMetadataOrder
 * @property {() => string[]} selectedMetadataFields
 * @property {(event: MouseEvent) => void} moveMetadataField
 *
 * appearance.js
 * @property {() => void} describeLookPreset
 * @property {() => void} applyLookPreset
 * @property {() => void} validateCustomCss
 *
 * easing-editor.js
 * @property {() => number[]} easingPoints
 * @property {(points: readonly unknown[]) => void} setEasingPoints
 * @property {() => string} easingCss
 * @property {() => void} renderEasingEditor
 * @property {() => void} playEasingDemo
 * @property {() => void} cancelEasingDemo
 * @property {(points?: number[]) => void} customizeEasing
 * @property {(circle: SVGElement) => void} bindEasingHandle
 *
 * visibility.js
 * @property {() => void} updateConditionalVisibility
 *
 * preview.js
 * @property {() => void} updatePreview
 * @property {() => void} previewTransition
 * @property {(device: string) => void} setPreviewDevice
 * @property {() => Promise<void>} loadPreviewItems
 * @property {() => void} cancelPreviewAnimation
 *
 * server-data.js
 * @property {(selectId: string, id: string | null | undefined, name: string | null | undefined) => void} restoreMediaOption
 * @property {(searchId: string, selectId: string, buttonId: string) => Promise<void>} searchOpeningMedia
 * @property {() => Promise<JellyfinParentalRating[]>} getParentalRatings
 * @property {() => Promise<void>} loadUsers
 * @property {() => Promise<void>} loadLibraries
 * @property {() => Promise<void>} loadCollections
 * @property {() => Promise<void>} loadRatings
 * @property {(mode: string) => Promise<void>} loadModeData
 *
 * config-form.js
 * @property {(config: PluginConfiguration) => void} applyConfig
 * @property {(config: PluginConfiguration) => PluginConfiguration} applyFormToConfig
 * @property {() => PluginConfiguration} currentFormConfig
 *
 * import-export.js
 * @property {() => void} exportSettings
 * @property {(file: File | undefined) => Promise<void>} importSettings
 *
 * lifecycle.js
 * @property {() => Promise<void>} handleShow
 * @property {() => Promise<void>} handleModeChange
 * @property {(event: Event) => Promise<void>} handleSubmit
 */

/**
 * Everything the settings page shares: the core from page.js and every feature.
 * index.js builds it before any handler runs, so features call each other through it.
 * @typedef {ReturnType<typeof import("./page.js").createPageCore> & PageFeatures} Page
 */

export {};
