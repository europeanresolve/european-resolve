export interface VolunteerLocale {
  // volunteer.meta.*
  "volunteer.meta.title": string;
  "volunteer.meta.ogTitle": string;
  "volunteer.meta.description": string;

  // volunteer page
  "volunteer.title": string;
  "volunteer.intro": string;

  // volunteer.positions.*
  "volunteer.positions.heading": string;
  "volunteer.positions.timeCommitment": string;
  "volunteer.positions.location": string;
  "volunteer.positions.deadline": string;
  "volunteer.positions.apply": string;
  "volunteer.positions.applyLabel": string;
  "volunteer.positions.checking": string;
  "volunteer.positions.emptyHeading": string;
  "volunteer.positions.emptyBody": string;
  "volunteer.positions.errorHeading": string;
  "volunteer.positions.errorBody": string;
  "volunteer.positions.retry": string;

  // volunteer.form.*
  "volunteer.form.submit": string;
  "volunteer.form.submitting": string;
  "volunteer.form.heading": string;
  "volunteer.form.requiredNote": string;
  "volunteer.form.position": string;
  "volunteer.form.positionPlaceholder": string;
  "volunteer.form.name": string;
  "volunteer.form.email": string;
  "volunteer.form.phone": string;
  "volunteer.form.cityCountry": string;
  "volunteer.form.cityCountryHint": string;
  "volunteer.form.languages": string;
  "volunteer.form.languagesHint": string;
  "volunteer.form.language.en": string;
  "volunteer.form.language.fr": string;
  "volunteer.form.language.nl": string;
  "volunteer.form.language.de": string;
  "volunteer.form.language.uk": string;
  "volunteer.form.helpNote": string;
  "volunteer.form.helpNoteHint": string;
  "volunteer.form.availability": string;
  "volunteer.form.availabilityHint": string;
  "volunteer.form.consent": string;
  "volunteer.form.privacyLink": string;
  "volunteer.form.honeypot": string;
  "volunteer.form.noscript": string;

  // volunteer.error.*
  "volunteer.error.summaryHeading": string;
  "volunteer.error.position": string;
  "volunteer.error.positionClosed": string;
  "volunteer.error.name": string;
  "volunteer.error.email": string;
  "volunteer.error.emailInvalid": string;
  "volunteer.error.cityCountry": string;
  "volunteer.error.languages": string;
  "volunteer.error.availability": string;
  "volunteer.error.consent": string;
  "volunteer.error.invalid": string;
  "volunteer.error.sendHeading": string;
  "volunteer.error.network": string;
  "volunteer.error.rateLimited": string;
  "volunteer.error.unavailable": string;

  // volunteer.success.*
  "volunteer.success.heading": string;
  "volunteer.success.body": string;
}

export interface WorkLocale {
  "work.heading": string;
  "work.intro": string;
  "work.allActivities": string;
  "work.previous": string;
  "work.next": string;
  "work.progress": string;
  "work.campaign": string;
  "work.meta.title": string;
  "work.listIntro": string;
  "work.breadcrumbHome": string;
  "work.share.label": string;
  "work.share.whatsapp": string;
  "work.share.linkedin": string;
  "work.share.facebook": string;
  "work.share.bluesky": string;
  "work.share.email": string;
  "work.share.copy": string;
  "work.share.copied": string;
  "work.share.copyFailed": string;
  "work.tableLabel": string;
  "work.loading": string;
  "work.notFound.title": string;
  "work.notFound.body": string;
  "work.notFound.metaTitle": string;
  "work.seeAll": string;
  "work.unavailable.title": string;
  "work.unavailable.body": string;
  "work.reload": string;
}

export interface Locale extends Partial<VolunteerLocale>, Partial<WorkLocale> {
  // hero.* — EventHero
  "hero.overline": string;
  "hero.title": string;
  "hero.description": string;
  "hero.readMore": string;
  "hero.whyHeading": string;
  "hero.whyBody": string;
  "hero.scheduleHeading": string;
  "hero.scheduleIntro": string;
  "hero.scheduleGathering": string;
  "hero.scheduleFlag": string;
  "hero.scheduleRun": string;
  "hero.scheduleAfter": string;
  "hero.scheduleOrganisers": string;
  "hero.participateHeading": string;
  "hero.participateBody": string;
  "hero.updatesHeading": string;
  "hero.updatesBodyBefore": string;
  "hero.updatesBodyAfter": string;
  "hero.facebookEventLink": string;
  "hero.notesHeading": string;
  "hero.notesBody": string;
  "hero.closing": string;
  "hero.beneficiary": string;

  // tracks.* — TrackCards
  "tracks.heading": string;
  "tracks.subtitle": string;
  "tracks.trackAOverline": string;
  "tracks.trackATitle": string;
  "tracks.trackADescription": string;
  "tracks.trackAFeatures": string;
  "tracks.trackACta": string;
  "tracks.trackBOverline": string;
  "tracks.trackBTitle": string;
  "tracks.trackBDescription": string;
  "tracks.trackBFeatures": string;
  "tracks.trackBCta": string;

  // progress.* — ProgressSection
  "progress.overline": string;
  "progress.indicator": string;
  "progress.raised": string;
  "progress.goal": string;
  "progress.participants": string;
  "progress.donors": string;
  "progress.barLabel": string;
  "progress.finalResults": string;

  // register.* — Registration page, RegistrationForm, ConfirmationPanel
  "register.overline": string;
  "register.title": string;
  "register.titleRegistration": string;
  "register.titleConfirmation": string;
  "register.changeTier": string;
  "register.subtitle": string;
  "register.heading": string;
  "register.descriptionSupporter": string;
  "register.descriptionRunner": string;
  "register.errorSummary": string;
  "register.firstName": string;
  "register.lastName": string;
  "register.email": string;
  "register.tshirtSize": string;
  "register.socksSize": string;
  "register.gdprHeading": string;
  "register.gdprRunner": string;
  "register.gdprSupporter": string;
  "register.commsHeading": string;
  "register.commsText": string;
  "register.continue": string;
  "register.submitting": string;
  "register.failedFallback": string;
  "register.networkError": string;
  "register.errorFirstName": string;
  "register.errorLastName": string;
  "register.errorEmail": string;
  "register.errorTshirt": string;
  "register.errorSocks": string;
  "register.errorGdpr": string;
  "register.confirmHeading": string;
  "register.confirmParticipantId": string;
  "register.confirmName": string;
  "register.confirmTier": string;
  "register.confirmAmount": string;
  "register.confirmRewardsHeading": string;
  "register.confirmDonationHeading": string;
  "register.confirmDonationInstructions": string;
  "register.confirmAfterDonation": string;
  "register.confirmButton": string;
  "register.confirmingPayment": string;
  "register.confirmedHeading": string;
  "register.confirmedRunner": string;
  "register.confirmedSupporter": string;
  "register.confirmFailed": string;
  "register.confirmNetworkError": string;
  "register.interruptedSession": string;
  "register.verifyingPayment": string;
  "paymentForm.loading": string;
  "register.needInvoice": string;
  "register.startOver": string;
  "register.abandonRegistration": string;
  "register.alreadyPaidHeading": string;
  "register.alreadyPaidMessage": string;
  "register.alreadyPaidCta": string;
  "register.paymentReceivedHeading": string;
  "register.paymentReceivedMessage": string;
  "register.stockWarningHeading": string;
  "register.stockWarningBody": string;

  // tierCard.* — TierCard
  "tierCard.badge": string;
  "tierCard.selected": string;
  "tierCard.select": string;
  "tierCard.tagline.supporter": string;
  "tierCard.tagline.sprinter": string;
  "tierCard.tagline.relay-runner": string;
  "tierCard.tagline.marathoner": string;
  "tierCard.tagline.ultramarathoner": string;
  /** "·"-separated reward list, split at render time. */
  "tierCard.rewards.supporter": string;
  "tierCard.rewards.sprinter": string;
  "tierCard.rewards.relay-runner": string;
  "tierCard.rewards.marathoner": string;
  "tierCard.rewards.ultramarathoner": string;

  // fundraise.* — Fundraise page, FundraiseForm wizard
  "fundraise.overline": string;
  "fundraise.title": string;
  "fundraise.subtitle": string;
  "fundraise.step1": string;
  "fundraise.step2": string;
  "fundraise.step3": string;
  "fundraise.step1Heading": string;
  "fundraise.photoLabel": string;
  "fundraise.displayName": string;
  "fundraise.displayNamePlaceholder": string;
  "fundraise.personalMessage": string;
  "fundraise.messagePlaceholder": string;
  "fundraise.goalLabel": string;
  "fundraise.nextRunner": string;
  "fundraise.step2Heading": string;
  "fundraise.firstName": string;
  "fundraise.lastName": string;
  "fundraise.email": string;
  "fundraise.phone": string;
  "fundraise.tshirtSize": string;
  "fundraise.language": string;
  "fundraise.country": string;
  "fundraise.gdprHeading": string;
  "fundraise.gdprText": string;
  "fundraise.commsHeading": string;
  "fundraise.commsText": string;
  "fundraise.back": string;
  "fundraise.nextReview": string;
  "fundraise.step3Heading": string;
  "fundraise.reviewPage": string;
  "fundraise.reviewDisplayName": string;
  "fundraise.reviewMessage": string;
  "fundraise.reviewGoal": string;
  "fundraise.reviewPhoto": string;
  "fundraise.reviewUploaded": string;
  "fundraise.reviewNone": string;
  "fundraise.reviewRegistration": string;
  "fundraise.reviewTier": string;
  "fundraise.reviewFullName": string;
  "fundraise.reviewEmail": string;
  "fundraise.reviewTshirt": string;
  "fundraise.reviewCountry": string;
  "fundraise.submitButton": string;
  "fundraise.submitting": string;
  "fundraise.networkError": string;
  "fundraise.globalError": string;
  "fundraise.errorDisplayName": string;
  "fundraise.errorMessageRequired": string;
  "fundraise.errorMessageLength": string;
  "fundraise.errorGoal": string;
  "fundraise.errorTier": string;
  "fundraise.errorFirstName": string;
  "fundraise.errorLastName": string;
  "fundraise.errorEmail": string;
  "fundraise.errorCountry": string;
  "fundraise.errorGdpr": string;
  "fundraise.errorPhoto": string;
  "fundraise.errorPhotoType": string;

  // confirmation.* — FundraiserConfirmation
  "confirmation.heading": string;
  "confirmation.subheading": string;
  "confirmation.shareableLink": string;
  "confirmation.copy": string;
  "confirmation.copied": string;
  "confirmation.editLink": string;
  "confirmation.editHint": string;
  "confirmation.registrationHeading": string;
  "confirmation.participantId": string;
  "confirmation.tier": string;
  "confirmation.amount": string;
  "confirmation.rewardsHeading": string;
  "confirmation.paymentHeading": string;
  "confirmation.paymentInstructions": string;
  "confirmation.afterDonation": string;
  "confirmation.confirmButton": string;
  "confirmation.confirming": string;
  "confirmation.confirmed": string;
  "confirmation.confirmError": string;
  "confirmation.confirmFailed": string;
  "confirmation.interruptedSession": string;
  "confirmation.verifyingPayment": string;
  "confirmation.viewPage": string;
  "confirmation.shareHeading": string;

  // fundraiser.* — FundraiserPage
  "fundraiser.notFoundHeading": string;
  "fundraiser.notFoundText": string;
  "fundraiser.createOwn": string;
  "fundraiser.draftBanner": string;
  "fundraiser.nameSuffix": string;
  "fundraiser.personalGoal": string;
  "fundraiser.raisedSoFar": string;
  "fundraiser.collectiveTotal": string;
  "fundraiser.donateHeading": string;
  "fundraiser.shareHeading": string;
  "fundraiser.ctaButton": string;
  "fundraiser.thankYouDonation": string;
  "fundraiser.manualConfirm": string;
  "fundraiser.publishing": string;
  "fundraiser.publish": string;
  "fundraiser.edit": string;
  "fundraiser.editMessage": string;
  "fundraiser.editGoal": string;
  "fundraiser.save": string;
  "fundraiser.saving": string;
  "fundraiser.saveFailed": string;
  "fundraiser.cancel": string;

  // donorWall.* — DonorWall, DonorWallForm
  "donorWall.heading": string;
  "donorWall.empty": string;
  "donorWall.loading": string;
  "donorWall.gateButton": string;
  "donorWall.nameLabel": string;
  "donorWall.namePlaceholder": string;
  "donorWall.messageLabel": string;
  "donorWall.messagePlaceholder": string;
  "donorWall.posting": string;
  "donorWall.postButton": string;
  "donorWall.thankYou": string;
  "donorWall.privacyNotice": string;
  "donorWall.errorName": string;
  "donorWall.errorMessage": string;
  "donorWall.networkError": string;
  "donorWall.globalError": string;

  // event.* — Landing page, CoOrganiserBar
  "event.coOrganisers": string;

  // social.* — SocialShareButtons
  "social.shareWhatsApp": string;
  "social.shareLinkedIn": string;
  "social.shareFacebook": string;
  "social.shareX": string;
  "social.shareEmail": string;
  "social.copyLink": string;
  "social.shareMessage": string;

  // common.* — Shared strings
  "common.loading": string;
  "common.charCount": string;
  "common.optional": string;

  // closed.* — Post-event mode
  "closed.eventCompleted": string;
  "closed.thankYou": string;
  "closed.registrationClosed": string;
  "closed.fundraiseClosed": string;
  "closed.seeResults": string;
  "closed.donationsClosed": string;
  "closed.finalResults": string;
  "closed.galleryHeading": string;
  "closed.galleryLead": string;
  "closed.viewGalleryOnDrive": string;
  "closed.fundraiserArchived": string;
  "closed.totalRaised": string;
  "closed.chargingStations": string;
  "closed.impactStatement": string;
  "closed.impactUpdatePending": string;
  "closed.deploymentUpdateHeading": string;
  "closed.deploymentUpdateLead": string;
  "closed.deploymentUpdateBullet1": string;
  "closed.deploymentUpdateBullet2": string;
  "closed.deploymentUpdateBullet3": string;
  "closed.deploymentUpdateBullet4": string;
  "closed.deploymentUpdateBullet5": string;
  "closed.rewardsMerchHeading": string;
  "closed.rewardsMerchIntro": string;
  "closed.rewardsMerchPickupLead": string;
  "closed.rewardsMerchLocationName": string;
  "closed.rewardsMerchContactLead": string;
  "closed.rewardsMerchContactName": string;
  "closed.rewardsMerchContactSuffix": string;

  // nav.* — Breadcrumb labels
  "nav.events": string;
  "nav.register": string;
  "nav.fundraise": string;
  "nav.fundraiser": string;
}
