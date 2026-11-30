/**
 * Social Media Adapter Interface & Mock Implementation
 * Simulates emergency requests harvested from social feeds (#ChennaiFloods, #SOSVelachery)
 */

class SocialMediaAdapter {
  constructor() {
    this.feed = [
      {
        id: 'tweet_101',
        platform: 'X',
        handle: '@chennai_citizen',
        text: 'SOS! Velachery 100 feet road completely flooded. Water entered ground floor. 3 people trapped. #ChennaiFloods #SOSVelachery',
        lat: 12.9759,
        lng: 80.2212,
        timestamp: new Date().toISOString()
      },
      {
        id: 'tweet_102',
        platform: 'X',
        handle: '@tambaram_updates',
        text: 'Mudichur road near Tambaram submerged under 5ft water. Need food packets for 15 families at shelter school. #TambaramSOS',
        lat: 12.9249,
        lng: 80.1000,
        timestamp: new Date().toISOString()
      }
    ];
  }

  async getRecentEmergencyPosts() {
    return this.feed;
  }
}

const socialMediaAdapter = new SocialMediaAdapter();

module.exports = {
  socialMediaAdapter,
  SocialMediaAdapter
};
