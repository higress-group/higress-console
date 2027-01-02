/*
 * Copyright (c) 2022-2026 Alibaba Group Holding Ltd.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with
 * the License. You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on
 * an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations under the License.
 */
package com.alibaba.higress.sdk.util;

import java.util.Locale;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.apache.commons.lang3.StringUtils;

import lombok.extern.slf4j.Slf4j;

/**
 * Parses byte size configurations expressed either as a plain byte count or with a unit suffix.
 */
@Slf4j
public class ByteSizeUtil {

    /**
     * The largest value the uint32 field carrying the byte size in Envoy can hold.
     */
    public static final long MAX_UINT32_VALUE = 4294967295L;

    private static final Pattern SIZE_PATTERN = Pattern.compile("^(\\d+)([a-z]*)$");

    private ByteSizeUtil() {
    }

    /**
     * Parses the given text into a byte count. The text may be a plain number (bytes) or a number followed by a
     * unit suffix, e.g. 1024, 100M, 100MB, 1G. Units are case-insensitive and based on 1024.
     *
     * @param text the text to parse, may be null
     * @return the parsed byte count, or an empty optional when the text is blank or invalid
     */
    public static Optional<Long> parse(String text) {
        if (StringUtils.isBlank(text)) {
            return Optional.empty();
        }
        Matcher matcher = SIZE_PATTERN.matcher(text.trim().toLowerCase(Locale.ROOT));
        if (!matcher.matches()) {
            return Optional.empty();
        }
        long value;
        try {
            value = Long.parseLong(matcher.group(1));
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
        Long multiplier = multiplierOf(matcher.group(2));
        if (multiplier == null) {
            return Optional.empty();
        }
        try {
            return Optional.of(Math.multiplyExact(value, multiplier));
        } catch (ArithmeticException e) {
            return Optional.empty();
        }
    }

    /**
     * Resolves the byte size configured by the given raw value. A blank value resolves to the default value
     * silently, while an invalid value is logged and also resolves to the default value.
     *
     * @param rawValue the raw configuration value, may be null
     * @param defaultValue the value used when the raw value is blank or invalid
     * @return the resolved byte count
     */
    public static long resolve(String rawValue, long defaultValue) {
        if (StringUtils.isBlank(rawValue)) {
            return defaultValue;
        }
        Optional<Long> parsed = parse(rawValue);
        if (!parsed.isPresent() || parsed.get() <= 0 || parsed.get() > MAX_UINT32_VALUE) {
            log.warn("Invalid byte size value [{}], using the default value [{}] instead.", rawValue, defaultValue);
            return defaultValue;
        }
        return parsed.get();
    }

    private static Long multiplierOf(String unit) {
        switch (unit) {
            case "":
            case "b":
                return 1L;
            case "k":
            case "kb":
            case "kib":
                return 1024L;
            case "m":
            case "mb":
            case "mib":
                return 1024L * 1024L;
            case "g":
            case "gb":
            case "gib":
                return 1024L * 1024L * 1024L;
            default:
                return null;
        }
    }
}
