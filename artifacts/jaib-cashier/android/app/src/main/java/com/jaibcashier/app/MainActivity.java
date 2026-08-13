package com.jaibcashier.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(JaibCashierPlugin.class);
        super.onCreate(savedInstanceState);
    }
}