import type { Locale, VolunteerLocale, WorkLocale } from "./types";

export const en = {
  // hero
  "hero.overline": "Charity run · Brussels",
  "hero.title": "Run for Ukraine: Charity Run for 35 Years of Independence",
  "hero.description":
    "Join us in Brussels on 23 August, Ukraine's National Flag Day and the eve of the 35th anniversary of Ukraine's Independence, for the Run for Ukraine, a charity run open to everyone, regardless of age or fitness level. With this run, we raise funds to support the Hurkit Foundation in purchasing portable power stations that provide electricity to Ukraine's air defence units where it is needed most.",
  "hero.readMore": "Read more about the event",
  "hero.whyHeading": "Why participate and donate?",
  "hero.whyBody":
    "The portable power stations we're funding keep Ukraine's air defence units operational where reliable electricity is hardest to find, helping protect the skies and the people beneath them. The initiative is supported by the Hurkit Foundation, a Ukrainian NGO working directly with the air defence units on the ground. Run in solidarity and celebrate together: after the run, join us at Beguinage Square for Ukrainian cuisine, a festive concert, and a traditional craft fair marking Ukraine's Independence Day.",
  "hero.scheduleHeading": "Event details",
  "hero.scheduleIntro":
    "Open to all. Choose between two routes: 5 km at a relaxed pace (beginner level) or 8 km at a faster pace (medium level). Both finish at Beguinage Square.",
  "hero.scheduleGathering":
    "10:00. Gathering of participants at Place du Luxembourg, registration and running bib collection",
  "hero.scheduleFlag":
    "11:00. Ceremony of the Ukrainian National Flag unfurling",
  "hero.scheduleRun": "11:30. Run starts",
  "hero.scheduleAfter":
    "Afterwards. Celebrations continue at Beguinage Square with Ukrainian food, music, and a craft fair",
  "hero.scheduleOrganisers":
    "Organised by the Embassy of Ukraine in Belgium, UVRC, and European Resolve.",
  "hero.participateHeading": "How to participate",
  "hero.participateBody":
    "Pick a donation tier, then register and make your donation using the options below. Join us at 10:00 on 23 August at Place du Luxembourg. Can't run? No worries! You can still donate and comment \"Support from a distance.\"",
  "hero.updatesHeading": "Communication and updates",
  "hero.updatesBodyBefore":
    "Email is our primary channel of communication. Routine announcements until the event date are published on the",
  "hero.updatesBodyAfter":
    ". Important announcements are sent by email as well.",
  "hero.facebookEventLink": "Facebook event page",
  "hero.notesHeading": "Important notes",
  "hero.notesBody":
    "We will publish all fundraising reports for transparency on the WhyDonate page, so make sure to leave your email to get updates. Please share this fundraiser with friends to maximize impact!",
  "hero.closing": "Thank you for your support!",
  "hero.beneficiary": "Beneficiary:",

  // tracks
  "tracks.heading": "Choose your track",
  "tracks.subtitle": "Two ways to support, one goal. Pick your\u00a0track.",
  "tracks.trackAOverline": "Track A",
  "tracks.trackATitle": "Join the Campaign",
  "tracks.trackADescription":
    "Pick a tier and contribute directly: run on the day or simply support from anywhere. Your fee funds charging stations for defenders.",
  "tracks.trackAFeatures": "Choose your tier · Rewards vary · Run optional",
  "tracks.trackACta": "See tiers →",
  "tracks.trackBOverline": "Track B",
  "tracks.trackBTitle": "Fundraise for the Team",
  "tracks.trackBDescription":
    "Create a personal fundraising page and rally your network. Every donation counts toward the collective goal, then show up and run.",
  "tracks.trackBFeatures": "Personal page · Shareable link · Live stats",
  "tracks.trackBCta": "Create my page →",

  // progress
  "progress.overline": "Live progress",
  "progress.indicator": "Updated live",
  "progress.raised": "Raised",
  "progress.goal": "Goal",
  "progress.participants": "Participants",
  "progress.donors": "Donors",
  "progress.barLabel": "€{raised} raised · Goal €{goal}",
  "progress.finalResults": "Final results",

  // register
  "register.overline": "Track A · Join the Campaign",
  "register.title": "Pick a tier",
  "register.titleRegistration": "Registration",
  "register.titleConfirmation": "Confirmation",
  "register.changeTier": "Change tier",
  "register.subtitle":
    "Every tier directly funds charging stations for Ukraine's defenders. Run on the day or simply support from anywhere.",
  "register.heading": "Your details",
  "register.descriptionSupporter":
    "Select the donation amount on the next page.",
  "register.descriptionRunner":
    "Run 5 or 8 kilometres with us on 23 August. We will keep you updated with the event information via email.",
  "register.errorSummary": "Please fix the following:",
  "register.firstName": "First name",
  "register.lastName": "Last name",
  "register.email": "Email",
  "register.tshirtSize": "T-shirt size",
  "register.socksSize": "Socks size",
  "register.gdprHeading": "GDPR consent (required)",
  "register.gdprRunner":
    "I agree to my data being processed for the purpose of race registration and safety, in line with the privacy notice.",
  "register.gdprSupporter":
    "I agree to my data being processed for the purpose of event registration and donation tracking, in line with the privacy notice.",
  "register.commsHeading": "Ongoing communications (optional)",
  "register.commsText":
    "Send me news about future editions and the beneficiary's work. I can unsubscribe at any time.",
  "register.continue": "Continue",
  "register.submitting": "Registering...",
  "register.failedFallback": "Registration failed. Please try again.",
  "register.networkError":
    "Could not connect to the registration server. Please try again later.",
  "register.errorFirstName": "First name is required",
  "register.errorLastName": "Last name is required",
  "register.errorEmail": "Valid email address is required",
  "register.errorTshirt": "T-shirt size is required",
  "register.errorSocks": "Socks size is required",
  "register.errorGdpr": "GDPR consent is required to register",
  "register.confirmHeading": "Your entry has been recorded!",
  "register.confirmParticipantId": "Your ID: {id}",
  "register.confirmName": "Name",
  "register.confirmTier": "Tier",
  "register.confirmAmount": "Amount",
  "register.confirmRewardsHeading": "Your rewards",
  "register.confirmDonationHeading": "Complete your registration",
  "register.confirmDonationInstructions":
    "Please confirm the amount of €{amount} or more below to complete your {tierName} registration.",
  "register.confirmAfterDonation": "After completing your donation above:",
  "register.confirmButton": "I\u2019ve completed my donation",
  "register.confirmingPayment": "Confirming\u2026",
  "register.confirmedHeading": "Payment received, thank you!",
  "register.confirmedRunner":
    "Your registration is now complete. You'll receive your race materials at the event.",
  "register.confirmedSupporter":
    "Thank you for supporting from afar! You'll receive a digital certificate by email.",
  "register.confirmFailed": "Confirmation failed",
  "register.confirmNetworkError":
    "Could not confirm payment. Please try again.",
  "register.interruptedSession":
    "It looks like your session was interrupted. If you\u2019ve already completed your payment, please contact us at info@european-resolve.org with your payment confirmation and we\u2019ll update your registration.",
  "register.verifyingPayment": "Verifying payment\u2026",
  "paymentForm.loading": "Loading payment form\u2026",
  "register.needInvoice": "Need your invoice?",
  "register.startOver": "Register again",
  "register.abandonRegistration": "Abandon and restart registration",
  "register.alreadyPaidHeading": "Thank you for joining our campaign!",
  "register.alreadyPaidMessage":
    "We've received your payment and will keep you posted with campaign and event updates.",
  "register.alreadyPaidCta": "Back to event page",
  "register.paymentReceivedHeading": "Thank you, your payment was received!",
  "register.paymentReceivedMessage": "We will keep you posted via email.",
  "register.stockWarningHeading": "Physical rewards temporarily out of stock",
  "register.stockWarningBody":
    "Our stock of physical rewards (stickers, socks, t-shirts, and scarves) is currently exhausted. You can still register and complete your donation. Rewards will be provided once our next order arrives. To coordinate collection, email",

  // tierCard
  "tierCard.badge": "Most chosen",
  "tierCard.selected": "Selected",
  "tierCard.select": "Select {tierName}",
  "tierCard.tagline.supporter": "Support the mission without running 🪷",
  "tierCard.tagline.sprinter": "You are always the first to participate! 🙋",
  "tierCard.tagline.relay-runner":
    "Get that baton and carry the mission forward 💪",
  "tierCard.tagline.marathoner": "Go the distance for Ukraine 🚀",
  "tierCard.tagline.ultramarathoner":
    "Night or day, your commitment is endless 💫",
  "tierCard.rewards.supporter": "Hear how your donation helped",
  "tierCard.rewards.sprinter": "Running · Sticker pack",
  "tierCard.rewards.relay-runner":
    "Running · Sticker pack · Running socks · 1 raffle ticket",
  "tierCard.rewards.marathoner":
    "Running · T-shirt · Sticker pack · Traditional Ukrainian meal · 3 raffle tickets",
  "tierCard.rewards.ultramarathoner":
    "Running · Sticker pack · Silk scarf by a Ukrainian designer brand · Traditional Ukrainian meal · 5 raffle tickets",

  // fundraise
  "fundraise.overline": "Track B · Fundraise for the Team",
  "fundraise.title": "Your fundraising page",
  "fundraise.subtitle":
    "Takes about a minute. Share your page with friends and family to help reach the collective goal, then show up and run.",
  "fundraise.step1": "1. Your page",
  "fundraise.step2": "2. Runner details",
  "fundraise.step3": "3. Review",
  "fundraise.step1Heading": "Set up your fundraising page",
  "fundraise.photoLabel": "+ Photo",
  "fundraise.displayName": "Display name",
  "fundraise.displayNamePlaceholder": "How you want to appear on your page",
  "fundraise.personalMessage": "Personal message",
  "fundraise.messagePlaceholder": "Why are you running? What drives you?",
  "fundraise.goalLabel": "Personal goal (€)",
  "fundraise.nextRunner": "Next: Runner details →",
  "fundraise.step2Heading": "Your runner registration",
  "fundraise.firstName": "First name",
  "fundraise.lastName": "Last name",
  "fundraise.email": "Email",
  "fundraise.phone": "Phone",
  "fundraise.tshirtSize": "T-shirt size",
  "fundraise.language": "Language",
  "fundraise.country": "Country",
  "fundraise.gdprHeading": "GDPR consent (required)",
  "fundraise.gdprText":
    "I agree to my data being processed for the purpose of race registration and safety, in line with the privacy notice.",
  "fundraise.commsHeading": "Ongoing communications (optional)",
  "fundraise.commsText":
    "Send me news about future editions and the beneficiary's work.",
  "fundraise.back": "← Back",
  "fundraise.nextReview": "Next: Review →",
  "fundraise.step3Heading": "Review and submit",
  "fundraise.reviewPage": "Your fundraising page",
  "fundraise.reviewDisplayName": "Display name",
  "fundraise.reviewMessage": "Message",
  "fundraise.reviewGoal": "Goal",
  "fundraise.reviewPhoto": "Photo",
  "fundraise.reviewUploaded": "Uploaded",
  "fundraise.reviewNone": "None",
  "fundraise.reviewRegistration": "Runner registration",
  "fundraise.reviewTier": "Tier",
  "fundraise.reviewFullName": "Full name",
  "fundraise.reviewEmail": "Email",
  "fundraise.reviewTshirt": "T-shirt",
  "fundraise.reviewCountry": "Country",
  "fundraise.submitButton": "Create page and register (€{price})",
  "fundraise.submitting": "Creating\u2026",
  "fundraise.networkError":
    "Network error. Please check your connection and try again.",
  "fundraise.globalError": "Something went wrong. Please try again.",
  "fundraise.errorDisplayName": "Display name must be 2-50 characters",
  "fundraise.errorMessageRequired": "Message is required",
  "fundraise.errorMessageLength": "Message must be under 500 characters",
  "fundraise.errorGoal": "Goal must be a whole number between 10 and 100,000",
  "fundraise.errorTier": "Please select a tier",
  "fundraise.errorFirstName": "First name is required",
  "fundraise.errorLastName": "Last name is required",
  "fundraise.errorEmail": "Valid email address is required",
  "fundraise.errorCountry": "Country is required",
  "fundraise.errorGdpr": "GDPR consent is required to register",
  "fundraise.errorPhoto": "Photo must be under 5MB",
  "fundraise.errorPhotoType": "Photo must be JPEG, PNG, or WebP",

  // confirmation (FundraiserConfirmation)
  "confirmation.heading": "Your fundraising page is ready!",
  "confirmation.subheading": "Share your page with friends and family, {name}",
  "confirmation.shareableLink": "Your shareable link",
  "confirmation.copy": "Copy",
  "confirmation.copied": "Copied!",
  "confirmation.editLink": "Secret edit link, save this!",
  "confirmation.editHint":
    "This link lets you edit and publish your page. Keep it private.",
  "confirmation.registrationHeading": "Runner registration",
  "confirmation.participantId": "Your ID: {id}",
  "confirmation.tier": "Tier",
  "confirmation.amount": "Amount",
  "confirmation.rewardsHeading": "Your rewards",
  "confirmation.paymentHeading": "Complete your €{amount} donation",
  "confirmation.paymentInstructions":
    "Select the €{amount} option below to complete your {tierName} registration.",
  "confirmation.afterDonation": "After completing your donation above:",
  "confirmation.confirmButton": "I\u2019ve completed my donation",
  "confirmation.confirming": "Confirming\u2026",
  "confirmation.confirmed": "Payment confirmed, you're all set!",
  "confirmation.confirmError": "Could not confirm payment. Please try again.",
  "confirmation.confirmFailed": "Confirmation failed",
  "confirmation.interruptedSession":
    "It looks like your session was interrupted. If you\u2019ve already completed your payment, please contact us at info@european-resolve.org with your payment confirmation and we\u2019ll update your registration.",
  "confirmation.verifyingPayment": "Verifying payment\u2026",
  "confirmation.viewPage": "View your page →",
  "confirmation.shareHeading": "Share your page",

  // fundraiser (FundraiserPage)
  "fundraiser.notFoundHeading": "Fundraiser not found",
  "fundraiser.notFoundText":
    "This fundraiser doesn't exist or may have been removed.",
  "fundraiser.createOwn": "Create your own fundraiser →",
  "fundraiser.draftBanner":
    "This page is a draft. Only the creator can see it",
  "fundraiser.nameSuffix": "'s page",
  "fundraiser.personalGoal": "Personal goal: €{goal}",
  "fundraiser.raisedSoFar": "Raised so far: €{raised}",
  "fundraiser.collectiveTotal":
    "Part of one shared campaign: €{total} raised together so far",
  "fundraiser.donateHeading": "Donate",
  "fundraiser.shareHeading": "Share this page",
  "fundraiser.ctaButton": "Support {name}",
  "fundraiser.thankYouDonation": "Thank you for your donation!",
  "fundraiser.manualConfirm": "I\u2019ve completed my donation",
  "fundraiser.publishing": "Publishing\u2026",
  "fundraiser.publish": "Publish this page",
  "fundraiser.edit": "Edit fundraiser",
  "fundraiser.editMessage": "Your message",
  "fundraiser.editGoal": "Fundraising goal (€)",
  "fundraiser.save": "Save changes",
  "fundraiser.saving": "Saving…",
  "fundraiser.saveFailed": "Failed to save changes",
  "fundraiser.cancel": "Cancel",

  // donorWall
  "donorWall.heading": "Supporters",
  "donorWall.empty": "No supporters yet, be the first!",
  "donorWall.loading": "Loading\u2026",
  "donorWall.gateButton": "I've donated, leave a message of support",
  "donorWall.nameLabel": "Your name",
  "donorWall.namePlaceholder": "How you want to appear",
  "donorWall.messageLabel": "Your message",
  "donorWall.messagePlaceholder": "A word of encouragement...",
  "donorWall.posting": "Posting\u2026",
  "donorWall.postButton": "Post to wall",
  "donorWall.thankYou": "Thank you for your support!",
  "donorWall.privacyNotice": "Your name and message will be publicly visible.",
  "donorWall.errorName": "Name must be 2-50 characters",
  "donorWall.errorMessage": "Message must be 5-200 characters",
  "donorWall.networkError": "Network error. Please try again.",
  "donorWall.globalError": "Something went wrong.",

  // event
  "event.coOrganisers": "Co-organised by",

  // social
  "social.shareWhatsApp": "Share on WhatsApp",
  "social.shareLinkedIn": "Share on LinkedIn",
  "social.shareFacebook": "Share on Facebook",
  "social.shareX": "Share on X",
  "social.shareEmail": "Share via Email",
  "social.copyLink": "Copy link",
  "social.shareMessage":
    "Support {title}'s fundraiser for Run for Ukraine! Every euro funds portable power stations for Ukraine's air defence units.",

  // common
  "common.loading": "Loading",
  "common.charCount": "{count}/{max}",
  "common.optional": "(optional)",

  // closed (post-event mode)
  "closed.eventCompleted": "Event completed · 23 August 2026",
  "closed.thankYou":
    "Thank you to every runner, donor, and supporter who made this possible.",
  "closed.registrationClosed": "Registration is closed",
  "closed.fundraiseClosed": "Fundraiser creation is closed",
  "closed.seeResults": "See the event results →",
  "closed.donationsClosed": "Donations are closed",
  "closed.finalResults": "Final results",
  "closed.galleryHeading": "Event Photos",
  "closed.galleryLead":
    "Browse photos from the run on Google Drive.",
  "closed.viewGalleryOnDrive": "View photos on Google Drive →",
  "closed.fundraiserArchived": "This fundraiser page is archived",
  "closed.totalRaised": "Total raised",
  "closed.chargingStations": "Charging stations funded",
  "closed.impactStatement":
    "Every euro raised went directly to Hurkit for portable charging stations for Ukraine's defenders.",
  "closed.impactUpdatePending":
    "Hurkit will confirm how many stations your donations funded. We'll update this page and share news by email as soon as we have the figures. Check back soon.",
  "closed.deploymentUpdateHeading": "Deployment update · 12 September 2026",
  "closed.deploymentUpdateLead":
    "Hurkit confirms all funds have been paid and eight portable power stations purchased for three recipient units. Deliveries and unit reports are still in progress.",
  "closed.deploymentUpdateBullet1":
    "Purchased for the 54th Separate Mechanised Brigade named after Hetman Ivan Mazepa: three Oukitel BP3000E (2048 Wh, 3200 W)",
  "closed.deploymentUpdateBullet2":
    "Purchased for the 13th Khartiia Operational Brigade: one EcoFlow DELTA 3 Max (2048 Wh, 2400 W) and two EcoFlow Delta 2 (1024 Wh, 1800 W)",
  "closed.deploymentUpdateBullet3":
    "Purchased for the 30th Prince Konstanty Ostrogski Mechanized Brigade: two EcoFlow Delta 2 (1024 Wh, 1800 W)",
  "closed.deploymentUpdateBullet4":
    "Support from the run will also reach air defence units that work on Shahed drone interception",
  "closed.deploymentUpdateBullet5":
    "Reports from the units expected as deliveries complete",
  "closed.rewardsMerchHeading": "Rewards and merchandise",
  "closed.rewardsMerchIntro":
    "Plenty of dog tags and other merchandise remain from the event.",
  "closed.rewardsMerchPickupLead":
    "Participants are welcome to pick up their rewards at the",
  "closed.rewardsMerchLocationName": "Ukrainian Solidarity Café",
  "closed.rewardsMerchContactLead": "or contact",
  "closed.rewardsMerchContactName": "Olena",
  "closed.rewardsMerchContactSuffix": "for details.",

  // nav (breadcrumbs)
  "nav.events": "Events",
  "nav.register": "Register",
  "nav.fundraise": "Fundraise",
  "nav.fundraiser": "Fundraiser",
  "volunteer.meta.title": "Volunteer | European Resolve",
  "volunteer.meta.ogTitle": "Volunteer with European Resolve",
  "volunteer.meta.description":
    "Help European Resolve turn concern into action. See the open volunteer positions and apply online.",
  "volunteer.title": "Volunteer with European Resolve",
  "volunteer.intro":
    "European Resolve is a Brussels-based NGO working on European security, democracy and support for Ukraine. In November 2026 we published our first op-ed in La Libre. Now we're building the team to take our work further.",
  "volunteer.positions.heading": "Open positions",
  "volunteer.positions.timeCommitment": "Time commitment",
  "volunteer.positions.location": "Location",
  "volunteer.positions.deadline": "Apply by {date}",
  "volunteer.positions.apply": "Apply",
  "volunteer.positions.applyLabel": "Apply for {title}",
  "volunteer.positions.checking": "Checking open positions…",
  "volunteer.positions.emptyHeading": "No open positions right now",
  "volunteer.positions.emptyBody": "Check back later or write to {email}.",
  "volunteer.positions.errorHeading": "We couldn't load the open positions",
  "volunteer.positions.errorBody":
    "Check your connection and try again, or write to {email}.",
  "volunteer.positions.retry": "Try again",
  "volunteer.form.submit": "Send application",
  "volunteer.form.submitting": "Sending…",
  "volunteer.form.heading": "Your application",
  "volunteer.form.requiredNote":
    "All fields are required unless marked optional.",
  "volunteer.form.position": "Position",
  "volunteer.form.positionPlaceholder": "Choose a position",
  "volunteer.form.name": "Full name",
  "volunteer.form.email": "Email",
  "volunteer.form.phone": "Phone (optional)",
  "volunteer.form.cityCountry": "City and country",
  "volunteer.form.cityCountryHint": "For example, Brussels, Belgium",
  "volunteer.form.languages": "Languages you speak",
  "volunteer.form.languagesHint": "Choose at least one.",
  "volunteer.form.language.en": "English",
  "volunteer.form.language.fr": "French",
  "volunteer.form.language.nl": "Dutch",
  "volunteer.form.language.de": "German",
  "volunteer.form.language.uk": "Ukrainian",
  "volunteer.form.helpNote":
    "Anything else you'd like to tell us? (optional)",
  "volunteer.form.helpNoteHint":
    "Skills, experience or ideas. Up to 1000 characters.",
  "volunteer.form.availability": "Availability (optional)",
  "volunteer.form.availabilityHint":
    "For example: weekday evenings or weekends.",
  "volunteer.form.consent":
    "I agree that European Resolve stores the data in this form so the team can contact me about volunteering. We delete it within one month.",
  "volunteer.form.privacyLink": "Read our privacy policy",
  "volunteer.form.honeypot": "Leave this field empty",
  "volunteer.form.noscript":
    "The application form needs JavaScript. If you can't turn it on, write to {email}.",
  "volunteer.error.summaryHeading": "Please check your application",
  "volunteer.error.position": "Choose a position.",
  "volunteer.error.positionClosed":
    "This position is no longer open. Choose another one.",
  "volunteer.error.name": "Enter your name.",
  "volunteer.error.email": "Enter your email address.",
  "volunteer.error.emailInvalid":
    "Enter an email address like name@example.com.",
  "volunteer.error.cityCountry": "Enter your city and country.",
  "volunteer.error.languages": "Choose at least one language.",
  "volunteer.error.availability": "Tell us when you are available.",
  "volunteer.error.consent": "Tick this box so we can store your application.",
  "volunteer.error.invalid": "Check this answer.",
  "volunteer.error.sendHeading": "Your application was not sent",
  "volunteer.error.network":
    "We couldn't reach our server. Check your connection and try again.",
  "volunteer.error.rateLimited":
    "Too many applications came from your connection. Try again in an hour.",
  "volunteer.error.unavailable":
    "Something went wrong on our side. Try again in a few minutes or write to {email}.",
  "volunteer.success.heading": "Application sent",
  "volunteer.success.body":
    "Thanks, we received your application for {position}. We will contact you by email.",

  // work
  "work.heading": "Our work",
  "work.intro":
    "From closed-door advocacy to public campaigns, check out our latest activities:",
  "work.allActivities": "All activities",
  "work.previous": "Previous activity",
  "work.next": "Next activity",
  "work.progress": "{current} / {total}",
  "work.campaign": "Campaign: {name}",
  "work.meta.title": "Our work | European Resolve",
  "work.listIntro":
    "Roundtables, street actions, op-eds and campaigns for a safe, democratic Europe. Every activity, newest first, with what it achieved.",
  "work.breadcrumbHome": "Home",
  "work.share.label": "Share",
  "work.share.whatsapp": "Share on WhatsApp (opens in a new tab)",
  "work.share.linkedin": "Share on LinkedIn (opens in a new tab)",
  "work.share.facebook": "Share on Facebook (opens in a new tab)",
  "work.share.bluesky": "Share on Bluesky (opens in a new tab)",
  "work.share.email": "Share by email",
  "work.share.copy": "Copy link",
  "work.share.copied": "Link copied",
  "work.share.copyFailed": "Couldn't copy the link",
  "work.tableLabel": "Table",
  "work.loading": "Loading activity",
  "work.notFound.title": "We couldn't find this activity.",
  "work.notFound.body": "It may have been removed, or the link may be incomplete.",
  "work.notFound.metaTitle": "Activity not found | European Resolve",
  "work.seeAll": "See all our work",
  "work.unavailable.title": "This activity couldn't be loaded right now.",
  "work.unavailable.body": "Check your connection, then reload the activity.",
  "work.reload": "Reload activity",
} satisfies Locale & VolunteerLocale & WorkLocale;
