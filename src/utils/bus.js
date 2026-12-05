'use strict';

const { EventEmitter } = require('events');

/*
  Application-wide event bus. Services announce what happened ('target-changed')
  and other modules (such as the MQTT publisher) react, so a service never has
  to import the transport that delivers the change.
*/
module.exports = new EventEmitter();
