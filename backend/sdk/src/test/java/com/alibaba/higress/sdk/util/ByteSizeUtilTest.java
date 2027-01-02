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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import java.util.Optional;

import org.junit.jupiter.api.Test;

public class ByteSizeUtilTest {

    private static final long DEFAULT_VALUE = 100 * 1024 * 1024;

    @Test
    public void parsePlainNumberTest() {
        assertEquals(Optional.of(100L * 1024 * 1024), ByteSizeUtil.parse("104857600"));
        assertEquals(Optional.of(0L), ByteSizeUtil.parse("0"));
    }

    @Test
    public void parseWithUnitTest() {
        assertEquals(Optional.of(100L * 1024 * 1024), ByteSizeUtil.parse("100M"));
        assertEquals(Optional.of(100L * 1024 * 1024), ByteSizeUtil.parse("100MB"));
        assertEquals(Optional.of(100L * 1024 * 1024), ByteSizeUtil.parse("100mib"));
        assertEquals(Optional.of(1024L * 1024 * 1024), ByteSizeUtil.parse("1G"));
        assertEquals(Optional.of(1024L * 1024 * 1024), ByteSizeUtil.parse("1gb"));
        assertEquals(Optional.of(512L * 1024), ByteSizeUtil.parse("512K"));
        assertEquals(Optional.of(1024L), ByteSizeUtil.parse("1024B"));
    }

    @Test
    public void parseInvalidValueTest() {
        assertFalse(ByteSizeUtil.parse(null).isPresent());
        assertFalse(ByteSizeUtil.parse("").isPresent());
        assertFalse(ByteSizeUtil.parse("   ").isPresent());
        assertFalse(ByteSizeUtil.parse("abc").isPresent());
        assertFalse(ByteSizeUtil.parse("1.5M").isPresent());
        assertFalse(ByteSizeUtil.parse("-1").isPresent());
        assertFalse(ByteSizeUtil.parse("10X").isPresent());
        assertFalse(ByteSizeUtil.parse("99999999999999999999999").isPresent());
    }

    @Test
    public void resolveBlankValueTest() {
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve(null, DEFAULT_VALUE));
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("", DEFAULT_VALUE));
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("  ", DEFAULT_VALUE));
    }

    @Test
    public void resolveInvalidValueTest() {
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("abc", DEFAULT_VALUE));
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("1.5M", DEFAULT_VALUE));
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("0", DEFAULT_VALUE));
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("-1", DEFAULT_VALUE));
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("4294967296", DEFAULT_VALUE));
    }

    @Test
    public void resolveValidValueTest() {
        assertEquals(DEFAULT_VALUE, ByteSizeUtil.resolve("100M", DEFAULT_VALUE));
        assertEquals(4294967295L, ByteSizeUtil.resolve("4294967295", DEFAULT_VALUE));
        assertEquals(1L, ByteSizeUtil.resolve("1", DEFAULT_VALUE));
    }
}
